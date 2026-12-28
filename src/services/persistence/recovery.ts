import type { AppState } from '../../stores/useAppStore';
import { persistenceScope } from './db';
import { currentTab, liveTabs, tabId } from '../editor/tabId';

type Changes = Pick<AppState, 'snapshots' | 'messages' | 'liveId' | 'liveHtml' | 'vfs' |
  'isPublic' | 'publishedUrl' | 'localVersion' | 'remoteRevision' | 'remoteSnapshotIds'>;
export type Recovery = {
  key: string;
  projectId: string;
  time: number;
  /** Differs for every write; two writes can share one millisecond. */
  rev?: string;
  tab?: string | null;
  promptDraft: string;
  projectTitle: string;
  changes?: Changes;
  partial?: boolean;
  first?: boolean;
  payload?: boolean;
};

// Each document owns its journal. Never erase another live tab's edits on commit.
const SETTLED = ':settled';
const owner = Math.random().toString(36).slice(2);
function prefix(id?: string) {
  const account = 'vorkei:recovery:' + JSON.stringify(persistenceScope().databaseName) + ':';
  return id === undefined ? account : account + JSON.stringify(id) + ':';
}
export function forget(key: string, keepCurrentFor?: string) {
  if (keepCurrentFor && key === prefix(keepCurrentFor) + owner) return;
  if (cached?.key === key) cached = undefined;
  try { localStorage.removeItem(key); localStorage.removeItem(key + ':data'); localStorage.removeItem(key + SETTLED); } catch { /* Storage may be disabled. */ }
}
/** Marks this version as recovered or discarded. The journal belongs to the tab that wrote it, so a write
    landing at the same moment has another `rev` and is offered again. */
export function settle({ key, rev, time }: Recovery, keepCurrentFor?: string) {
  if (keepCurrentFor && key === prefix(keepCurrentFor) + owner) return;
  try { localStorage.setItem(key + SETTLED, rev ?? String(time)); } catch { forget(key); }
  void sweepSettled();
}
/** Removes settled journals whose tab is closed and can no longer write. */
export async function sweepSettled() {
  await tabId(); // after a reload this tab counts as open only once it has claimed its identity
  const live = await liveTabs();
  try {
    for (const mark of Object.keys(localStorage)) {
      if (!mark.startsWith(prefix()) || !mark.endsWith(SETTLED)) continue;
      const key = mark.slice(0, -SETTLED.length), item = JSON.parse(localStorage.getItem(key) ?? 'null') as Recovery | null;
      if (!item || (isSettled(key, item) && !(item.tab && live.has(item.tab)))) forget(key);
    }
  } catch { /* Storage may be disabled. */ }
}
const isSettled = (key: string, item: Recovery) => localStorage.getItem(key + SETTLED) === (item.rev ?? String(item.time));
// Small metadata changes synchronously on every keystroke. Large immutable
// snapshot data is separate and retried on an explicit persistence attempt.
let cached: { key: string; changes: Changes; stored: boolean } | undefined;
let warned: string | undefined;
function warnOnce(s: AppState, key: string, message: string) {
  if (warned === key) return;
  warned = key;
  s.toast(message, 'warn');
}
export function checkpoint(s: AppState, pending = false, textEdit = false) {
  const scope = persistenceScope();
  if (!scope.databaseName || scope.epoch !== s.workspaceEpoch) return false;
  const key = prefix(s.projectId) + owner;
  try {
    if ((!pending || (!s.snapshots.length && !s.messages.length)) && !s.promptDraft) {
      forget(key);
      warned = undefined;
      return true;
    }
    const { snapshots, messages, liveId, liveHtml, vfs, isPublic, publishedUrl,
      localVersion, remoteRevision, remoteSnapshotIds, promptDraft, projectTitle } = s;
    const changes = { snapshots, messages, liveId, liveHtml, vfs, isPublic,
      publishedUrl, localVersion, remoteRevision, remoteSnapshotIds };
    const dataKey = key + ':data';
    if (!pending) {
      localStorage.removeItem(dataKey);
      cached = undefined;
    } else if (!textEdit || cached?.key !== key ||
      Object.entries(changes).some(([k,v]) => Reflect.get(cached!.changes,k) !== v)) {
      cached = { key, changes, stored: false };
      try {
        localStorage.setItem(dataKey, JSON.stringify({ changes }));
        cached.stored = true;
      } catch {
        localStorage.removeItem(dataKey);
      }
    }
    const payload = pending && !!cached?.stored;
    const partial = pending && !payload;
    const metadata = JSON.stringify({ projectId:s.projectId, time:Date.now(), rev:crypto.randomUUID(), promptDraft,
      projectTitle, payload, partial, first:pending && localVersion === null, tab:currentTab() });
    try {
      localStorage.setItem(key, metadata);
    } catch (error) {
      if (!payload) throw error;
      localStorage.removeItem(dataKey);
      cached!.stored = false;
      localStorage.setItem(key, JSON.stringify({ ...JSON.parse(metadata), payload:false, partial:true }));
    }
    if (pending && !cached?.stored) {
      warnOnce(s, key, 'Záloha obsahuje iba názov a rozpísanú správu. Zmeny kódu sa nezmestili.');
      return false;
    }
    warned = undefined;
    return true;
  } catch {
    warnOnce(s, key, 'Zálohu konceptu sa nepodarilo uložiť.');
    return false;
  }
}
export function discardOwnJournal(id: string) {
  forget(prefix(id) + owner);
}

/** Keeps the text recoverable, but a reload of this tab no longer brings it back by itself. */
export function releaseJournal(id: string) {
  const key = prefix(id) + owner;
  try {
    const item = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (item?.tab) localStorage.setItem(key, JSON.stringify({ ...item, tab: null }));
  } catch { /* Storage may be disabled. */ }
}

/** `tab` narrows the search to journals written by that browser tab, `key` to a single journal. */
export function findRecovery(id?: string, { tab, key: only }: { tab?: string; key?: string } = {}): Recovery | null {
  let latest: Recovery | null = null;
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.endsWith(':data') || key.endsWith(SETTLED) || !key.startsWith(prefix(id)) || (only && key !== only)) continue;
      let item: Recovery;
      try { item = JSON.parse(localStorage.getItem(key) ?? 'null'); }
      catch { continue; }
      if (typeof item?.promptDraft !== 'string' || typeof item.projectTitle !== 'string') continue;
      if (!Number.isFinite(item.time) || typeof item.projectId !== 'string' || !key.startsWith(prefix(item.projectId))) continue;
      // The tab still showing the text gets it back even after another tab settled the offer.
      if (tab ? item.tab !== tab : isSettled(key, item)) continue;
      if (latest && item.time <= latest.time) continue;
      const { projectId, time, rev, promptDraft, projectTitle } = item;
      let changes: Changes | undefined;
      if (item.payload) {
        try { item.changes = JSON.parse(localStorage.getItem(key + ':data') ?? 'null')?.changes; }
        catch { item.changes = undefined; }
        if (!item.changes) item.partial = true;
      }
      if (item.changes) {
        const { snapshots, messages, liveId, liveHtml, vfs, isPublic, publishedUrl,
          localVersion, remoteRevision, remoteSnapshotIds } = item.changes;
        if (!Array.isArray(snapshots) || !Array.isArray(messages) || !vfs || !remoteSnapshotIds) continue;
        // Another tab can move lastProject while this project's journal is still pending.
        if (!id && !snapshots.length && !messages.length && !promptDraft.trim()) continue;
        changes = { snapshots, messages, liveId, liveHtml, vfs, isPublic, publishedUrl,
          localVersion, remoteRevision, remoteSnapshotIds };
      } else if (!id && !(item.partial && item.first)) continue;
      latest = { projectId, time, rev, promptDraft, projectTitle, changes, key, partial:item.partial, first:item.first };
    }
  } catch { /* An unreadable journal must not prevent opening the saved project. */ }
  return latest;
}
