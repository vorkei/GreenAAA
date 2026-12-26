import type { AppState } from '../../stores/useAppStore';
import { persistenceScope } from './db';

type Changes = Pick<AppState, 'snapshots' | 'messages' | 'liveId' | 'liveHtml' | 'vfs' |
  'isPublic' | 'publishedUrl' | 'localVersion' | 'remoteRevision' | 'remoteSnapshotIds'>;
export type Recovery = {
  key: string;
  time: number;
  promptDraft: string;
  projectTitle: string;
  changes?: Changes;
};

// Each document owns its journal. Never erase another live tab's edits on commit.
const owner = Math.random().toString(36).slice(2);
function prefix(id: string) {
  return 'vorkei:recovery:' + JSON.stringify([persistenceScope().databaseName, id]) + ':';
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
    if (!pending && !s.promptDraft) { localStorage.removeItem(key); return true; }
    const { snapshots, messages, liveId, liveHtml, vfs, isPublic, publishedUrl,
      localVersion, remoteRevision, remoteSnapshotIds, promptDraft, projectTitle } = s;
    const changes = pending ? { snapshots, messages, liveId, liveHtml, vfs, isPublic,
      publishedUrl, localVersion, remoteRevision, remoteSnapshotIds } : undefined;
    localStorage.setItem(key, JSON.stringify({ time: Date.now(), promptDraft, projectTitle, changes }));
    return true;
  } catch { return false; }
}
export function findRecovery(id: string): Recovery | null {
  let latest: Recovery | null = null;
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(prefix(id))) continue;
      const item = JSON.parse(localStorage.getItem(key) ?? 'null');
      if (typeof item?.promptDraft !== 'string' || typeof item.projectTitle !== 'string') continue;
      if (!latest || item.time > latest.time) latest = { ...item, key };
    }
  } catch { /* An unreadable journal must not prevent opening the saved project. */ }
  return latest;
}
