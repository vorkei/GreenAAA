/* Identity of this browser tab. sessionStorage keeps it across a reload; "Duplicate tab" copies it,
   so a Web Lock decides who owns it and the copy gets a new one. */
const KEY = 'vorkei:tab';
const LOCK = 'vorkei:tab:';
const locks = () => (typeof navigator === 'undefined' ? undefined : navigator.locks);
let own: Promise<string> | undefined;

/** `crypto.randomUUID` is missing in the same older browsers that have no Web Locks. */
export const newId = () => crypto.randomUUID?.() ??
  Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');

/** Takes the lock if nobody has it and keeps it until the page goes away. The browser answers yes or no,
    so a busy main thread only delays the answer and never changes it. */
function take(id: string): Promise<boolean> {
  return new Promise(resolve => {
    locks()!.request(LOCK + id, { ifAvailable: true }, lock => {
      resolve(lock !== null);
      return lock === null ? undefined : new Promise<never>(() => {});
    }).catch(() => resolve(false));
  });
}
/** After a reload the previous page may need a moment to release its lock. */
async function hold(id: string): Promise<boolean> {
  for (let attempt = 0; attempt < 10; attempt++) {
    if (attempt) await new Promise(resolve => setTimeout(resolve, 50));
    if (await take(id)) return true;
  }
  return false;
}

async function claim(): Promise<string> {
  let id: string | null = null;
  try { id = sessionStorage.getItem(KEY); } catch { /* Storage may be disabled. */ }
  id ??= newId();
  if (locks() && !await hold(id)) {
    id = newId();
    await hold(id);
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
   identity and remembers the pages that stood in this tab before it. */
const PAGE = 'vorkei:page';
let page: string[] | undefined;
function currentPage() {
  if (page) return page;
  page = [newId()];
  try {
    const before: unknown = JSON.parse(sessionStorage.getItem(PAGE) ?? '[]');
    // Only pages some stored backup or its mark still names, in any account; that also bounds the list.
    const backups = [localStorage, sessionStorage].flatMap(storage => Object.keys(storage)
      .filter(key => key.startsWith('vorkei:recovery:') && !key.endsWith(':data')).map(key => storage.getItem(key) ?? ''));
    if (Array.isArray(before)) page.push(...before.filter(id => typeof id === 'string' && backups.some(text => text.includes(id))));
    sessionStorage.setItem(PAGE, JSON.stringify(page));
  } catch { /* Storage may be disabled. */ }
  return page;
}
/** Who writes the backups of this page. */
export const writerId = () => (locks() ? currentTab() : currentPage()[0]);
/** Writers whose text belongs on this page: the tab itself or, without Web Locks, also the pages it replaced. */
export const ownWriters = () => (locks() ? [currentTab()] : currentPage()).filter(id => id !== null);
export const knowsLiveTabs = () => !!locks();

export async function liveTabs(): Promise<Set<string>> {
  const held = (await locks()?.query())?.held ?? [];
  return new Set(held.flatMap(lock => lock.name?.startsWith(LOCK) ? [lock.name.slice(LOCK.length)] : []));
}
