import { useRef, useState } from 'react';
import { c } from '#classes';

const rows = [['2027014', 'Tlačiareň Ruža', 1240], ['2027015', 'Pekáreň u Žofie', 318], ['2027016', 'Stolárstvo Čierny', 2960], ['2027017', 'Kvetinárstvo Púčik', 86]] as const;
const bars = [['Po', 8], ['Ut', 12], ['St', 9], ['Št', 15], ['Pi', 20]] as const;

/** The same markup, data and scripts for both variants. Only the class names differ. */
export function App() {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <div data-style="uctovny" data-theme="light" className={c.page}>
      <header className={c.header}><div className={c.bar}><strong className={c.brand}>Účtovník</strong><nav aria-label="Hlavné menu" className={c.nav}><a className={c.navLink} href="#f">Faktúry</a><a className={c.navLink} href="#n">Náklady</a></nav></div></header>
      <main className={c.main}>
        <h1 className={c.h1}>Faktúry</h1>
        <form className={c.card} onSubmit={event => { event.preventDefault(); if (name.trim()) { setError(''); dialog.current?.showModal(); } else setError('Zadaj názov klienta.'); }}>
          <div className={c.field}><label className={c.label} htmlFor="klient">Klient</label><input className={c.input} id="klient" value={name} aria-invalid={error ? true : undefined} onChange={event => setName(event.target.value)} />{error && <p role="alert" className={c.error}>{error}</p>}</div>
          <button className={c.button} type="submit">Vytvoriť faktúru</button>
        </form>
        <section className={c.card} aria-label="Zoznam faktúr"><div className={c.scroll} role="region" aria-label="Tabuľka faktúr" tabIndex={0}><table className={c.table}><thead><tr className={c.headRow}><th className={c.th}>Číslo</th><th className={c.th}>Klient</th><th className={c.thNumber}>Suma v €</th></tr></thead><tbody>{rows.map(([id, client, total]) => <tr className={c.row} key={id}><td className={c.td}>{id}</td><td className={c.td}>{client}</td><td className={c.tdNumber}>{total}</td></tr>)}</tbody></table></div></section>
        <figure className={c.card}><figcaption className={c.label}>Vystavené faktúry podľa dňa</figcaption><div className={c.chart} role="img" aria-label="Pondelok 8, utorok 12, streda 9, štvrtok 15, piatok 20">{bars.map(([day, value]) => <div className={c.column} key={day}><span className={c.barItem} style={{ height: `${value * 5}%` }} /></div>)}</div><div className={c.days} aria-hidden="true">{bars.map(([day]) => <span className={c.day} key={day}>{day}</span>)}</div></figure>
        <dialog ref={dialog} className={c.dialog} aria-labelledby="hotovo"><h2 className={c.h2} id="hotovo">Vytvoriť faktúru?</h2><p className={c.muted}>Klient: {name}</p><div className={c.actions}><button className={c.secondary} type="button" onClick={() => dialog.current?.close()}>Späť</button><button className={c.button} type="button" onClick={() => dialog.current?.close()}>Vytvoriť</button></div></dialog>
      </main>
    </div>
  );
}
