import type { AppState } from '../../stores/useAppStore';
import { persistenceScope } from './db';

type Changes = Pick<AppState, 'snapshots' | 'messages' | 'liveId' | 'liveHtml' | 'vfs' |
  'isPublic' | 'publishedUrl' | 'localVersion' | 'remoteRevision' | 'remoteSnapshotIds'>;
export type Recovery = {
  key: string;
  projectId: string;
  time: number;
  promptDraft: string;
  projectTitle: string;
  changes?: Changes;
};

// Each document owns its journal. Never erase another live tab's edits on commit.
const owner = Math.random().toString(36).slice(2);
function prefix(id?: string) {
  const account = 'vorkei:recovery:' + JSON.stringify(persistenceScope().databaseName) + ':';
  return id === undefined ? account : account + JSON.stringify(id) + ':';
}
export function forget(key: string, keepCurrentFor?: string) {
  if (keepCurrentFor && key === prefix(keepCurrentFor) + owner) return;
  try { localStorage.removeItem(key); } catch { /* Storage may be disabled. */ }
}
export function checkpoint(s: AppState, pending = false) {
  const scope = persistenceScope();
  if (!scope.databaseName || scope.epoch !== s.workspaceEpoch) return false;
  const key = prefix(s.projectId) + owner;
  try {
    if ((!pending || (!s.snapshots.length && !s.messages.length)) && !s.promptDraft) { localStorage.removeItem(key); return true; }
    const { snapshots, messages, liveId, liveHtml, vfs, isPublic, publishedUrl,
      localVersion, remoteRevision, remoteSnapshotIds, promptDraft, projectTitle } = s;
    const changes = pending ? { snapshots, messages, liveId, liveHtml, vfs, isPublic,
      publishedUrl, localVersion, remoteRevision, remoteSnapshotIds } : undefined;
    localStorage.setItem(key, JSON.stringify({ projectId: s.projectId, time: Date.now(), promptDraft, projectTitle, changes }));
    return true;
  } catch { return false; }
}
export function discardOwnJournal(id: string) {
  forget(prefix(id) + owner);
}

export function findRecovery(id?: string): Recovery | null {
  let latest: Recovery | null = null;
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(prefix(id))) continue;
      let item: Recovery;
      try { item = JSON.parse(localStorage.getItem(key) ?? 'null'); }
      catch { continue; }
      if (typeof item?.promptDraft !== 'string' || typeof item.projectTitle !== 'string') continue;
      if (!Number.isFinite(item.time) || typeof item.projectId !== 'string' || !key.startsWith(prefix(item.projectId))) continue;
      if (latest && item.time <= latest.time) continue;
      const { projectId, time, promptDraft, projectTitle } = item;
      let changes: Changes | undefined;
      if (item.changes) {
        const { snapshots, messages, liveId, liveHtml, vfs, isPublic, publishedUrl,
          localVersion, remoteRevision, remoteSnapshotIds } = item.changes;
        if (!Array.isArray(snapshots) || !Array.isArray(messages) || !vfs || !remoteSnapshotIds) continue;
        // A first prompt has no snapshot or IndexedDB record to identify it yet.
        if (!id && (localVersion !== null || (!snapshots.length && !promptDraft.trim()))) continue;
        changes = { snapshots, messages, liveId, liveHtml, vfs, isPublic, publishedUrl,
          localVersion, remoteRevision, remoteSnapshotIds };
      } else if (!id) continue;
      latest = { projectId, time, promptDraft, projectTitle, changes, key };
    }
  } catch { /* An unreadable journal must not prevent opening the saved project. */ }
  return latest;
}
