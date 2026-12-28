/* Identity of this browser tab. sessionStorage keeps it across a reload; "Duplicate tab" copies it,
   so a Web Lock decides who owns it and the copy gets a new one. */
const KEY = 'vorkei:tab';
const LOCK = 'vorkei:tab:';
const locks = () => (typeof navigator === 'undefined' ? undefined : navigator.locks);
let own: Promise<string> | undefined;

/** `crypto.randomUUID` is missing in the same older browsers that have no Web Locks. */
export const newId = () => crypto.randomUUID?.() ??
  Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');

/** Holds the lock until the page goes away. */
function hold(id: string, waitMs: number): Promise<boolean> {
  return new Promise(resolve => {
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), waitMs);
    locks()!.request(LOCK + id, { signal: abort.signal }, () => {
      clearTimeout(timer);
      resolve(true);
      return new Promise<never>(() => {});
    }).catch(() => resolve(false));
  });
}

async function claim(): Promise<string> {
  let id: string | null = null;
  try { id = sessionStorage.getItem(KEY); } catch { /* Storage may be disabled. */ }
  id ??= newId();
  // After a reload the previous page may need a moment to release its lock.
  if (locks() && !await hold(id, 500)) {
    id = newId();
    await hold(id, 500);
  }
  try { sessionStorage.setItem(KEY, id); } catch { /* The id then lives only as long as the page. */ }
  return id;
}

export const tabId = () => (own ??= claim());

/** The stored identity without waiting. Reliable once `tabId()` has resolved. */
export function currentTab(): string | null {
  try { return sessionStorage.getItem(KEY); } catch { return null; }
}

/* Without Web Locks a duplicated tab cannot be told from a reloaded one. Each page then gets its own
   identity and remembers which page stood in this tab before it. */
const PAGE = 'vorkei:page';
let page: { own: string; previous: string | null } | undefined;
function currentPage() {
  if (page) return page;
  page = { own: newId(), previous: null };
  try { page.previous = sessionStorage.getItem(PAGE); sessionStorage.setItem(PAGE, page.own); } catch { /* Storage may be disabled. */ }
  return page;
}
/** Who writes the backups of this page. */
export const writerId = () => (locks() ? currentTab() : currentPage().own);
/** Writers whose text belongs on this page: the tab itself or, without Web Locks, also the page it replaced. */
export const ownWriters = () => (locks() ? [currentTab()] : [currentPage().own, currentPage().previous]).filter(id => id !== null);
export const knowsLiveTabs = () => !!locks();

export async function liveTabs(): Promise<Set<string>> {
  const held = (await locks()?.query())?.held ?? [];
  return new Set(held.flatMap(lock => lock.name?.startsWith(LOCK) ? [lock.name.slice(LOCK.length)] : []));
}
