import { useContext, useEffect, useRef, useState } from 'react';
import { authApi } from '../services/auth';
import { hasCodeDrafts } from '../services/editor/codeDrafts';
import { persistenceScope } from '../services/persistence/db';
import { useStore } from '../stores/useAppStore';
import { AccountContext, initials, type Account } from './accountContext';

type Pending = { everywhere: boolean; losses: string[] };

/** Čo by odhlásenie zmazalo. Rozpracovaný projekt sa najprv skúsi uložiť. */
async function findLosses(): Promise<string[]> {
  const losses: string[] = [];
  const store = useStore.getState();
  if (store.generating) losses.push('Prebiehajúce generovanie sa preruší.');
  if (store.pendingReview) losses.push('Neschválený návrh od AI sa zahodí.');
  if ((store.snapshots.length || store.messages.length) && store.saveStatus !== 'local' && store.saveStatus !== 'server' && !await store.persistNow())
    losses.push('Posledné zmeny projektu sa nepodarilo uložiť.');
  if (store.codeDraftDirty || await hasCodeDrafts(persistenceScope().databaseName).catch(() => true))
    losses.push('Neuložený kód sa zmaže.');
  return losses;
}

export function AccountActions({ account }: { account: Account }) {
  const toast = useStore(s => s.toast);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<Pending | null>(null);

  const signOut = async (everywhere: boolean) => {
    setBusy(true);
    const result = await (everywhere ? authApi.logoutAll() : authApi.logout());
    setBusy(false);
    // Vypršané prihlásenie: niet čo rušiť, stačí ukázať prihlasovaciu obrazovku.
    if (result.ok || result.error === 'unauthenticated') { account.onSignedOut(); return; }
    toast('Odhlásenie sa nepodarilo. Skontroluj pripojenie a skús to znova.', 'err');
  };
  const ask = async (everywhere: boolean) => {
    setBusy(true);
    const losses = await findLosses();
    setBusy(false);
    if (everywhere || losses.length) setPending({ everywhere, losses });
    else await signOut(false);
  };
  const changePassword = async () => {
    setBusy(true);
    const result = await authApi.forgotPassword(account.email);
    setBusy(false);
    if (result.ok) toast(`Odkaz na zmenu hesla sme poslali na ${account.email}. Platí 30 minút.`, 'ok');
    else toast(result.error === 'email_not_configured' ? 'Odosielanie e-mailov teraz nie je dostupné. Skús to neskôr.'
      : result.error === 'rate_limit' ? 'Priveľa pokusov, skús to o chvíľu.' : 'Odkaz sa nepodarilo odoslať. Skús to znova.', 'err');
  };

  return (
    // Klik neprejde na document: AppShell by po prekreslení tlačidiel zavrel Nastavenia.
    <div className="account-actions" onClick={event => event.stopPropagation()}>
      <p className="account-email" title={account.email}>{account.email}</p>
      {pending ? (
        <div role="alertdialog" aria-label="Potvrdenie odhlásenia">
          <p>{pending.everywhere ? 'Odhlásiš sa na všetkých zariadeniach, aj na tomto.' : 'Naozaj sa chceš odhlásiť?'}</p>
          {pending.losses.map(loss => <p className="account-loss" key={loss}>{loss}</p>)}
          <button type="button" className="chip" autoFocus disabled={busy} onClick={() => setPending(null)}>Zrušiť</button>
          <button type="button" className="chip account-danger" disabled={busy} onClick={() => void signOut(pending.everywhere)}>
            {pending.everywhere ? 'Áno, odhlásiť všade' : 'Zahodiť a odhlásiť'}
          </button>
        </div>
      ) : <>
        <button type="button" className="chip" disabled={busy} onClick={() => void changePassword()}>Zmeniť heslo</button>
        <button type="button" className="chip" disabled={busy} onClick={() => void ask(false)}>Odhlásiť sa</button>
        <button type="button" className="chip" disabled={busy} onClick={() => void ask(true)}>Odhlásiť všade</button>
      </>}
    </div>
  );
}

export function AccountMenu() {
  const account = useContext(AccountContext);
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); button.current?.focus(); } };
    // Zachytenie pred Reactom: tlačidlo, ktoré sa klikom prekreslí, by už v menu nebolo.
    const onClick = (event: MouseEvent) => { if (!wrap.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick, true);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('click', onClick, true); };
  }, [open]);
  // Server bez prihlásenia nemá účet, krúžok je iba znak.
  if (!account) return <div className="avatar-chip hide-m" aria-hidden="true">V</div>;
  return (
    <div className="pop-wrap hide-m" ref={wrap}>
      <button type="button" className="avatar-chip" ref={button} aria-label={'Účet ' + account.email} title="Účet" aria-expanded={open} aria-controls="accountPop"
        onClick={() => { useStore.setState({ settingsOpen: false, modelMenuOpen: false }); setOpen(!open); }}>{initials(account.email)}</button>
      {open && <div className="settings-pop open" id="accountPop"><h4>Účet</h4><AccountActions account={account} /></div>}
    </div>
  );
}
