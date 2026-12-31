/* Brána vydania: prejde iba vydanie, ktoré vlastník podpísal hardvérovým kľúčom.
   Spustenie: node --test deploy/release/test/   (Linux; ssh-keygen od Apple hardvérové kľúče nepozná) */
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { spawn, spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import process from 'node:process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PIN, SkKey, TOUCH } from './sk-signer.mjs';

const TOOL = join(dirname(fileURLToPath(import.meta.url)), '..', 'vorkei_release.py');
const NS = 'vorkei-release-v1';
const JOBS = ['secrets', 'test', 'postgres', 'sandbox-docker', 'deploy-rehearsal', 'production-images'];
const ROLES = ['api', 'runner', 'worker'];
const A = 'a'.repeat(40);
const B = 'b'.repeat(40);
const sha256 = (v) => createHash('sha256').update(v).digest('hex');
const iso = (seconds) => new Date(Date.now() + seconds * 1000).toISOString().replace(/\.\d+Z$/, 'Z');
const run = (args) => spawnSync('python3', ['-I', TOOL, ...args], { encoding: 'utf8' });

/** Malý, ale skutočný OCI archív: index, manifest, konfigurácia a SBOM príloha. */
function archive(dir, role, { revision = A, arch = 'amd64', sbom = true, corrupt = false, legacy } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'oci-'));
  mkdirSync(join(root, 'blobs/sha256'), { recursive: true });
  const blob = (value) => {
    const data = typeof value === 'string' ? value : JSON.stringify(value);
    const hash = sha256(data);
    writeFileSync(join(root, 'blobs/sha256', hash), data);
    return { digest: `sha256:${hash}`, size: Buffer.byteLength(data) };
  };
  const M = 'application/vnd.oci.image.manifest.v1+json';
  const layer = blob(`vrstva ${role} ${revision}`);
  const config = blob({ architecture: arch, os: 'linux', config: { Labels: { 'org.opencontainers.image.revision': revision } }, rootfs: { type: 'layers', diff_ids: [layer.digest] } });
  const manifest = blob({ schemaVersion: 2, mediaType: M, config, layers: [layer] });
  const manifests = [{ mediaType: M, ...manifest, platform: { architecture: arch, os: 'linux' } }];
  if (sbom) {
    const doc = blob({ predicateType: 'https://spdx.dev/Document' });
    const att = blob({ schemaVersion: 2, mediaType: M, config: blob({}), layers: [{ mediaType: 'application/vnd.in-toto+json', ...doc, annotations: { 'in-toto.io/predicate-type': 'https://spdx.dev/Document' } }] });
    manifests.push({ mediaType: M, ...att, platform: { architecture: 'unknown', os: 'unknown' }, annotations: { 'vnd.docker.reference.type': 'attestation-manifest', 'vnd.docker.reference.digest': manifest.digest } });
  }
  const index = blob({ schemaVersion: 2, mediaType: 'application/vnd.oci.image.index.v1+json', manifests });
  writeFileSync(join(root, 'index.json'), JSON.stringify({ schemaVersion: 2, manifests: [{ mediaType: 'application/vnd.oci.image.index.v1+json', ...index }] }));
  writeFileSync(join(root, 'oci-layout'), '{"imageLayoutVersion":"1.0.0"}');
  if (corrupt) writeFileSync(join(root, 'blobs/sha256', layer.digest.slice(7)), 'podvrhnutá vrstva');
  if (legacy) writeFileSync(join(root, 'manifest.json'), JSON.stringify(legacy));
  const made = spawnSync('tar', ['-cf', join(dir, `${role}.tar`), '-C', root, ...readdirSync(root)]);
  assert.equal(made.status, 0);
  rmSync(root, { recursive: true });
}

function build(dir, { commit = A, runId = 100, checks = {}, images = {} } = {}) {
  mkdirSync(dir, { recursive: true });
  for (const role of ROLES) archive(dir, role, { revision: commit, ...images[role] });
  const results = Object.fromEntries(JOBS.map((job) => [job, 'success']));
  writeFileSync(join(dir, 'checks.json'), JSON.stringify({ ...results, ...checks }));
  return run(['manifest', '--dir', dir, '--commit', commit, '--run-id', String(runId), '--run-attempt', '1', '--checks', join(dir, 'checks.json')]);
}

/* Zostavené vydania sa v rámci behu iba kopírujú, zostavenie je najpomalšia časť. */
const built = new Map();
function release(dir, options = {}) {
  const key = JSON.stringify(options);
  if (!built.has(key)) {
    const master = join(mkdtempSync(join(tmpdir(), 'vydanie-')), 'r');
    const made = build(master, options);
    assert.equal(made.status, 0, made.stderr);
    built.set(key, master);
  }
  cpSync(built.get(key), dir, { recursive: true });
  return dir;
}

function world() {
  const root = mkdtempSync(join(tmpdir(), 'brana-'));
  const owner = new SkKey();
  const w = { root, owner, etc: join(root, 'etc'), state: join(root, 'state'), policy: join(root, 'etc/policy.json') };
  mkdirSync(w.etc);
  const allowed = join(w.etc, 'allowed_signers');
  const revoked = join(w.etc, 'revoked_keys');
  writeFileSync(allowed, `owner ${owner.publicKey}\n`);
  writeFileSync(revoked, '');
  w.setPolicy = (extra = {}) => writeFileSync(w.policy, JSON.stringify({
    environment: 'production', server_id: 'srv-test-1', principal: 'owner', allowed_signers: allowed, revoked_keys: revoked,
    state_dir: w.state, max_ttl_seconds: 86400, required_checks: JOBS, ssh_keygen: process.env.TEST_SSH_KEYGEN ?? '/usr/bin/ssh-keygen', ...extra,
  }));
  w.setPolicy();
  for (const file of [allowed, revoked, w.policy]) chmodSync(file, 0o600);
  w.allow = (key) => writeFileSync(allowed, `owner ${key.publicKey}\n`);
  w.revoke = (key) => writeFileSync(revoked, `${key.publicKey}\n`);
  w.release = (name, options) => release(join(root, name), options);
  w.current = () => JSON.parse(readFileSync(join(w.state, 'state.json'), 'utf8'));
  w.approve = (dir, { change = {}, key = owner, flags, signedFlags, namespace = NS, after } = {}) => {
    const release = readFileSync(join(dir, 'release.json'));
    const approval = {
      schema: 1, purpose: 'vorkei-release', action: 'deploy', environment: 'production', server_id: 'srv-test-1',
      commit: JSON.parse(release).commit, release_sha256: sha256(release), previous_release_sha256: w.current().current?.release_sha256 ?? null,
      issued_at: iso(-60), expires_at: iso(3600), nonce: randomBytes(32).toString('hex'), ...change,
    };
    let text = JSON.stringify(approval);
    const signature = key.sign(text, namespace, flags, signedFlags);
    if (after) text = after(text);
    writeFileSync(join(dir, 'approval.json'), text);
    writeFileSync(join(dir, 'approval.json.sig'), signature);
    return approval;
  };
  w.begin = (dir) => run(['begin', '--policy', w.policy, '--dir', dir]);
  w.finish = (result) => run(['finish', '--policy', w.policy, '--result', result]);
  w.init = () => run(['init', '--policy', w.policy]);
  assert.equal(w.init().status, 0);
  return w;
}

/** Odmietnutie: nenulový kód, dôvod a žiadna zmena stavu. */
function denied(w, result, reason) {
  assert.equal(result.status, 3, `${result.stdout}${result.stderr}`);
  assert.match(result.stderr, reason);
  assert.equal(w.current().pending, null);
}

function deployed(w, name, options, change) {
  const dir = w.release(name, options);
  w.approve(dir, { change });
  const started = w.begin(dir);
  assert.equal(started.status, 0, started.stderr);
  assert.equal(w.finish('ok').status, 0);
  return dir;
}

test('platné vydanie prejde a vráti presné digesty', () => {
  const w = world();
  const dir = w.release('r1');
  w.approve(dir);
  const result = w.begin(dir);
  assert.equal(result.status, 0, result.stderr);
  const plan = JSON.parse(result.stdout);
  const manifest = JSON.parse(readFileSync(join(dir, 'release.json'), 'utf8'));
  assert.deepEqual(Object.keys(plan.images).sort(), ROLES);
  for (const role of ROLES) {
    assert.equal(plan.images[role].config_digest, manifest.images[role].config_digest);
    assert.equal(sha256(readFileSync(plan.images[role].archive)), manifest.images[role].archive_sha256);
    assert.ok(plan.images[role].archive.startsWith(w.state), 'nasadzuje sa kópia, ktorú volajúci nevie zmeniť');
  }
  assert.equal(w.current().pending.commit, A);
  assert.equal(w.finish('ok').status, 0);
  assert.equal(w.current().current.commit, A);
});

test('archív má manifest.json pre klasické úložisko Dockera a sedí s overeným obrazom', () => {
  const w = world();
  const dir = w.release('r1');
  const api = JSON.parse(readFileSync(join(dir, 'release.json'), 'utf8')).images.api;
  const out = spawnSync('tar', ['-xOf', join(dir, 'api.tar'), 'manifest.json'], { encoding: 'utf8' });
  assert.equal(out.status, 0, out.stderr);
  const [entry, ...rest] = JSON.parse(out.stdout);
  assert.equal(rest.length, 0);
  assert.equal(entry.Config, `blobs/sha256/${api.config_digest.slice(7)}`);
  assert.equal(entry.RepoTags, null);
  assert.equal(entry.Layers.length, 1);
});

test('podpísaný archív, z ktorého by klasický Docker načítal iný obraz', () => {
  const w = world();
  const dir = w.release('r1');
  archive(dir, 'api', { legacy: [{ Config: `blobs/sha256/${'0'.repeat(64)}`, RepoTags: null, Layers: [] }] });
  const file = join(dir, 'release.json');
  const manifest = JSON.parse(readFileSync(file, 'utf8'));
  manifest.images.api.archive_sha256 = sha256(readFileSync(join(dir, 'api.tar')));
  writeFileSync(file, JSON.stringify(manifest));
  w.approve(dir);
  denied(w, w.begin(dir), /manifest\.json/);
});

const signatures = {
  'cudzí kľúč': [() => ({ key: new SkKey() }), /podpis/],
  'obyčajný kľúč v súbore, hoci je povolený': [(w) => { const key = new SkKey(false); w.allow(key); return { key }; }, /hardvérov/],
  'zrušený kľúč': [(w) => { w.revoke(w.owner); return {}; }, /podpis/],
  'bez dotyku': [() => ({ flags: PIN }), /podpis|dotyk/],
  'bez PIN': [() => ({ flags: TOUCH }), /podpis|PIN/],
  'príznak PIN dopísaný po podpise': [() => ({ flags: TOUCH | PIN, signedFlags: TOUCH }), /podpis/],
  'podpis na iný účel': [() => ({ namespace: 'git' }), /podpis/],
  'schválenie zmenené po podpise': [() => ({ after: (t) => t.replace('"schema":1', '"schema": 1') }), /podpis/],
};
for (const [name, [options, reason]] of Object.entries(signatures)) {
  test(`podpis: ${name}`, () => {
    const w = world();
    const dir = w.release('r1');
    w.approve(dir, options(w));
    denied(w, w.begin(dir), reason);
  });
}

test('chýbajúci podpis', () => {
  const w = world();
  const dir = w.release('r1');
  w.approve(dir);
  rmSync(join(dir, 'approval.json.sig'));
  denied(w, w.begin(dir), /approval\.json\.sig/);
});

const approvals = {
  'iný účel': [{ purpose: 'staging-test' }, /iný účel/],
  'iné prostredie': [{ environment: 'staging' }, /iné prostredie/],
  'iný server': [{ server_id: 'srv-test-2' }, /iný server/],
  'iný commit': [{ commit: B }, /iný commit/],
  'iné vydanie': [{ release_sha256: '0'.repeat(64) }, /nepatrí/],
  'iná bežiaca verzia': [{ previous_release_sha256: '0'.repeat(64) }, /beží iná verzia/],
  'po platnosti': [{ issued_at: iso(-7200), expires_at: iso(-1) }, /už neplatí/],
  'z budúcnosti': [{ issued_at: iso(3600), expires_at: iso(7200) }, /z budúcnosti/],
  'platnosť dlhšia než 24 h': [{ expires_at: iso(90000) }, /nedovolená platnosť/],
  'platnosť končí pred vydaním': [{ issued_at: iso(-60), expires_at: iso(-120) }, /nedovolená platnosť/],
  'čas bez pásma': [{ expires_at: iso(3600).slice(0, -1) }, /neplatný čas/],
  'neznáma akcia': [{ action: 'force' }, /neznáma akcia/],
  'neznáme pole': [{ force: true }, /polia/],
  'krátky nonce': [{ nonce: 'ab' }, /neplatný nonce/],
  'nonce s cestou': [{ nonce: `../${'a'.repeat(61)}` }, /neplatný nonce/],
  'nesprávna verzia schémy': [{ schema: true }, /neznáma schéma/],
};
for (const [name, [change, reason]] of Object.entries(approvals)) {
  test(`schválenie: ${name}`, () => {
    const w = world();
    const dir = w.release('r1');
    w.approve(dir, { change });
    denied(w, w.begin(dir), reason);
  });
}

test('schválenie: rovnaký kľúč JSON dvakrát', () => {
  const w = world();
  const dir = w.release('r1');
  w.approve(dir);
  const text = readFileSync(join(dir, 'approval.json'), 'utf8').replace('{', '{"environment":"staging",');
  writeFileSync(join(dir, 'approval.json'), text);
  writeFileSync(join(dir, 'approval.json.sig'), w.owner.sign(text, NS));
  denied(w, w.begin(dir), /dvakrát/);
});

test('zmenený archív po podpise', () => {
  const w = world();
  const dir = w.release('r1');
  w.approve(dir);
  archive(dir, 'worker', { revision: A, sbom: false });
  denied(w, w.begin(dir), /worker/);
});

test('zmenený manifest po podpise', () => {
  const w = world();
  const dir = w.release('r1');
  w.approve(dir);
  writeFileSync(join(dir, 'release.json'), `${readFileSync(join(dir, 'release.json'), 'utf8')} `);
  denied(w, w.begin(dir), /release/);
});

test('podpísaný manifest, ktorý nesedí s obsahom archívu', () => {
  const w = world();
  const dir = w.release('r1');
  const file = join(dir, 'release.json');
  const manifest = JSON.parse(readFileSync(file, 'utf8'));
  manifest.images.api.config_digest = `sha256:${'0'.repeat(64)}`;
  writeFileSync(file, JSON.stringify(manifest));
  w.approve(dir);
  denied(w, w.begin(dir), /api/);
});

test('podpísaný manifest s neúspešnou kontrolou', () => {
  const w = world();
  const dir = w.release('r1');
  const file = join(dir, 'release.json');
  const manifest = JSON.parse(readFileSync(file, 'utf8'));
  manifest.checks.postgres = 'skipped';
  writeFileSync(file, JSON.stringify(manifest));
  w.approve(dir);
  denied(w, w.begin(dir), /postgres/);
});

test('archív ako odkaz na iný súbor', () => {
  const w = world();
  const dir = w.release('r1');
  w.approve(dir);
  const real = join(w.root, 'inde.tar');
  writeFileSync(real, readFileSync(join(dir, 'api.tar')));
  rmSync(join(dir, 'api.tar'));
  symlinkSync(real, join(dir, 'api.tar'));
  denied(w, w.begin(dir), /api/);
});

test('opakované použitie schválenia', () => {
  const w = world();
  const dir = w.release('r1');
  w.approve(dir);
  assert.equal(w.begin(dir).status, 0);
  assert.equal(w.finish('failed').status, 0);
  assert.equal(w.current().current, null);
  denied(w, w.begin(dir), /použit/);
});

test('dve súbežné použitia: prejde presne jedno', async () => {
  const w = world();
  const dir = w.release('r1');
  w.approve(dir);
  const once = () => new Promise((done) => {
    spawn('python3', ['-I', TOOL, 'begin', '--policy', w.policy, '--dir', dir]).on('close', done);
  });
  const codes = await Promise.all([once(), once(), once()]);
  assert.deepEqual(codes.sort(), [0, 3, 3]);
});

test('nedokončené nasadenie blokuje ďalšie', () => {
  const w = world();
  const first = w.release('r1');
  w.approve(first);
  assert.equal(w.begin(first).status, 0);
  const second = w.release('r2', { commit: B, runId: 101 });
  w.approve(second);
  const result = w.begin(second);
  assert.equal(result.status, 3);
  assert.match(result.stderr, /nedokončené/);
});

test('staršie vydanie neprejde ako nasadenie, iba ako podpísaný návrat', () => {
  const w = world();
  const old = deployed(w, 'r1');
  deployed(w, 'r2', { commit: B, runId: 101 });
  w.approve(old);
  denied(w, w.begin(old), /návrat/);
  w.approve(old, { change: { action: 'rollback' } });
  assert.equal(w.begin(old).status, 0);
  assert.equal(w.finish('ok').status, 0);
  assert.equal(w.current().current.commit, A);
});

test('návrat iba na vydanie, ktoré tu už bežalo', () => {
  const w = world();
  deployed(w, 'r2', { commit: B, runId: 101 });
  const never = w.release('r1');
  w.approve(never, { change: { action: 'rollback' } });
  denied(w, w.begin(never), /nebežalo/);
});

test('neúspešné vydanie nie je cieľ návratu a bežiaca verzia sa nezmení', () => {
  const w = world();
  deployed(w, 'r2', { commit: B, runId: 101 });
  const bad = w.release('r3', { commit: A, runId: 102 });
  w.approve(bad);
  assert.equal(w.begin(bad).status, 0);
  assert.equal(w.finish('failed').status, 0);
  assert.equal(w.current().current.commit, B);
  w.approve(bad, { change: { action: 'rollback' } });
  denied(w, w.begin(bad), /nebežalo/);
});

for (const file of ['policy.json', 'allowed_signers', 'revoked_keys']) {
  test(`konfigurácia zapisovateľná inými: ${file}`, () => {
    const w = world();
    const dir = w.release('r1');
    w.approve(dir);
    chmodSync(join(w.etc, file), 0o666);
    denied(w, w.begin(dir), /práva/);
  });
}

for (const [name, damage] of Object.entries({
  'chýbajúci stav': (w) => rmSync(join(w.state, 'state.json')),
  'poškodený stav': (w) => writeFileSync(join(w.state, 'state.json'), '{'),
  'chýbajúca evidencia nonce': (w) => rmSync(join(w.state, 'nonces'), { recursive: true }),
})) {
  test(`${name} nič nepovolí`, () => {
    const w = world();
    const dir = w.release('r1');
    w.approve(dir);
    damage(w);
    const result = w.begin(dir);
    assert.equal(result.status, 3);
    assert.match(result.stderr, /STOP/);
  });
}

test('init neprepíše existujúci stav', () => {
  const w = world();
  deployed(w, 'r1');
  assert.equal(w.init().status, 3);
  assert.equal(w.current().current.commit, A);
});

test('každý výsledok je v audite a záznam sa nedá nepozorovane zmeniť', () => {
  const w = world();
  const dir = deployed(w, 'r1');
  w.begin(dir);
  const file = join(w.state, 'audit.log');
  const events = readFileSync(file, 'utf8').trim().split('\n').map((line) => JSON.parse(line).event);
  assert.deepEqual(events, ['init', 'begin', 'finish', 'denied']);
  const audit = () => run(['audit', '--policy', w.policy]);
  assert.equal(audit().status, 0);
  writeFileSync(file, readFileSync(file, 'utf8').replace('"finish"', '"nothing"'));
  assert.equal(audit().status, 3);
});

for (const [name, options, reason] of [
  ['obraz z iného commitu', { images: { runner: { revision: B } } }, /runner/],
  ['iná platforma', { images: { api: { arch: 'arm64' } } }, /api/],
  ['chýbajúci SBOM', { images: { worker: { sbom: false } } }, /SBOM/],
  ['vrstva nesedí s digestom', { images: { api: { corrupt: true } } }, /digest/],
  ['podvrhnutý manifest.json', { images: { api: { legacy: [{ Config: 'x', RepoTags: ['a:b'], Layers: [] }] } } }, /manifest\.json/],
  ['preskočená kontrola', { checks: { 'deploy-rehearsal': 'skipped' } }, /deploy-rehearsal/],
]) {
  test(`manifest nevznikne: ${name}`, () => {
    const dir = join(mkdtempSync(join(tmpdir(), 'zle-')), 'r');
    const result = build(dir, options);
    assert.equal(result.status, 3, result.stderr);
    assert.match(result.stderr, reason);
    assert.equal(existsSync(join(dir, 'release.json')), false);
  });
}

test('pracovné kópie odmietnutých vydaní nezostávajú na disku', () => {
  const w = world();
  const dir = w.release('r1');
  w.approve(dir, { change: { environment: 'staging' } });
  denied(w, w.begin(dir), /STOP/);
  assert.deepEqual(readdirSync(join(w.state, 'releases')), []);
});
