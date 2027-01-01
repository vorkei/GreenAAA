import { afterEach, beforeEach, describe, expect, it, vi, type TestContext } from "vitest";
import { PublishService } from "../../server/publish/service";
import { ArtifactStore } from "../../server/publish/artifacts";
import { compiled, createPublishStorageFixture, type PublishStorageConnection } from "./publishStorageFixture";

export function publishStorageContract(name: string, connect: () => Promise<PublishStorageConnection>, native = false) {
  describe(name, () => {
    const fixtures = new WeakMap<TestContext, ReturnType<typeof createPublishStorageFixture>>();
    beforeEach(async context => {
      const fixture = createPublishStorageFixture(connect);
      fixtures.set(context, fixture);
      await fixture.ready;
    }, native ? 60000 : 10000);
    afterEach(async context => { await fixtures.get(context)?.dispose(); });
    it("expires an unknown-receipt compilation on new admission and fences its surviving compiler", async context => {
      const fixture = await fixtures.get(context)!.ready;
      const { db, config, selection, store, compiler, next, row, releaseCompile } = fixture;
      let { service } = fixture;
      config.maxOwnerBytes=1000;
      service = fixture.service = new PublishService(db,config,{ready:async()=>({ready:true,mode:"isolated"}),execute:compiler},{artifacts:store});
      const paused=releaseCompile(); compiler.mockImplementationOnce(()=>paused.promise);
      const physical=vi.spyOn(Object.getPrototypeOf(store),"physicalPut");
      await service.start("alice",selection);
      await db.query("UPDATE publish_jobs SET updated_at=$2 WHERE request_id=$1",[selection.requestId,new Date(Date.now()-180000).toISOString()]);
      const fresh=next(); await service.start("alice",fresh);
      expect(await row()).toMatchObject({state:"failed",storage_phase:"empty",artifact_bytes:0,error_code:"publish_build_expired"});
      paused.release(); await service.settled();
      expect((await service.status("alice",fresh.requestId)).state).toBe("published");
      expect(physical).toHaveBeenCalledTimes(1);
    });
    it("also sweeps expired compilation from status without requiring storage readiness", async context => {
      const fixture = await fixtures.get(context)!.ready;
      const { db, selection, store, compiler, row, releaseCompile } = fixture;
      const { service } = fixture;
      const paused=releaseCompile();compiler.mockImplementationOnce(()=>paused.promise);
      await service.start("alice",selection);
      await db.query("UPDATE publish_jobs SET updated_at=$2 WHERE request_id=$1",[selection.requestId,new Date(Date.now()-180000).toISOString()]);
      vi.spyOn(store,"ready").mockImplementation(()=>{throw new Error("Status must not inspect disk");});
      expect(await service.status("alice",selection.requestId)).toMatchObject({state:"failed",error:"publish_build_expired",url:null});
      expect(await row()).toMatchObject({storage_phase:"empty",artifact_bytes:0});
      paused.release();await service.settled();
    });
    it("never frees or retries an expired writing phase", async context => {
      const fixture = await fixtures.get(context)!.ready;
      const { db, config, selection, store, compiler, next, row, releaseCompile } = fixture;
      let { service } = fixture;
      config.maxOwnerBytes=1000; service=fixture.service=new PublishService(db,config,{ready:async()=>({ready:true,mode:"isolated"}),execute:compiler},{artifacts:store});
      const paused=releaseCompile();compiler.mockImplementationOnce(()=>paused.promise);
      await service.start("alice",selection);
      await db.query("UPDATE publish_jobs SET storage_phase='writing',artifact_sha256=$2,updated_at=$3 WHERE request_id=$1",[selection.requestId,"a".repeat(64),new Date(Date.now()-180000).toISOString()]);
      await expect(service.start("alice",next())).rejects.toMatchObject({code:"publish_capacity"});
      expect(await row()).toMatchObject({state:"building",storage_phase:"writing",artifact_bytes:1000});
      paused.release();await service.settled();
    });
    it("refuses unknown legacy storage rather than freeing a possible orphan", async context => {
      const fixture = await fixtures.get(context)!.ready;
      const { db, selection, next } = fixture;
      const { service } = fixture;
      await service.start("alice",selection);await service.settled();
      await db.query("UPDATE publish_jobs SET storage_phase='legacy_unknown' WHERE request_id=$1",[selection.requestId]);
      await expect(service.start("alice",next())).rejects.toMatchObject({code:"publish_storage_recovery_required"});
    });
    it("keeps two physical writers occupied after deadlines, cancels queued writes and leaves the real DB pool available", async context => {
      const fixture = await fixtures.get(context)!.ready;
      const { db, selection, gate, store, compiler, physicalPut, insideTransaction, releases, next, releaseCompile, assertDatabaseResponsive } = fixture;
      const { service } = fixture;
      const pause=releaseCompile();compiler.mockImplementation(()=>pause.promise);
      const jobs=Array.from({length:5},(_,index)=>index?next():selection);
      await Promise.all(jobs.map(job=>service.start("alice",job)));
      const prototype=Object.getPrototypeOf(store), real=physicalPut;
      let release!:()=>void;const blocked=new Promise<void>(resolve=>{release=resolve;});releases.push(release);
      let writes=0;
      vi.spyOn(prototype,"physicalPut").mockImplementation(async function(this:ArtifactStore,...args:unknown[]){const [id,html]=args;if(typeof id!=="string"||typeof html!=="string")throw new Error("Invalid synthetic physical put arguments");writes++;expect(insideTransaction.getStore()).not.toBe(true);await blocked;return real.call(this,id,html);});
      pause.release();await service.settled();
      expect(writes).toBe(2);expect(gate.stats).toEqual({active:2,queued:0});
      const phases=(await db.query("SELECT storage_phase,artifact_bytes,state FROM publish_jobs WHERE owner_id='alice'")).rows;
      expect(phases.filter(value=>value.storage_phase==="writing"&&value.artifact_bytes===1000&&value.state==="failed")).toHaveLength(2);
      expect(phases.filter(value=>value.storage_phase==="empty"&&value.artifact_bytes===0)).toHaveLength(3);
      await assertDatabaseResponsive();
      release();await gate.idle();
      await vi.waitFor(async()=>expect((await db.query("SELECT COUNT(*)::int AS n FROM publish_jobs WHERE storage_phase='retained' AND state='failed'")).rows[0].n).toBe(2));
      expect(writes).toBe(2);expect((await service.status("alice",selection.requestId)).url).toBeNull();
    });
    it("bounds five stalled inventories outside transactions and keeps authentication responsive", async context => {
      const fixture = await fixtures.get(context)!.ready;
      const { db, selection, gate, store, insideTransaction, releases, assertDatabaseResponsive } = fixture;
      const { service } = fixture;
      await service.start("alice",selection);await service.settled();
      const id=(await db.query("SELECT artifact_id FROM publish_jobs WHERE request_id=$1",[selection.requestId])).rows[0].artifact_id;
      let release!:()=>void;const blocked=new Promise<void>(resolve=>{release=resolve;});releases.push(release);
      let inventories=0;
      vi.spyOn(Object.getPrototypeOf(store),"physicalRetainedBytes").mockImplementation(async()=>{inventories++;expect(insideTransaction.getStore()).not.toBe(true);await blocked;return new Map([[id,Buffer.byteLength(compiled.html!)]]);});
      const results=await Promise.allSettled(Array.from({length:5},()=>store.retainedBytes([id])));
      expect(results.every(value=>value.status==="rejected")).toBe(true);
      expect(inventories).toBe(2);expect(gate.stats).toEqual({active:2,queued:0});
      await assertDatabaseResponsive();
      expect((await service.status("alice",selection.requestId)).state).toBe("published");
      release();await gate.idle();
    });
  });
}
