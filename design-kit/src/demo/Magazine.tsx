import { useState } from 'react';
import { AppShell, Button, EmptyState, Link, Tabs, TextField } from '../index';

const stories = [
  ['Rozhovor', 'Prečo sa architekti vracajú k tehle', 'Zuzana Ďurišová', '12 minút'], ['Mesto', 'Námestie, na ktorom sa dá sedieť', 'Peter Hľadík', '7 minút'], ['Remeslo', 'Posledná dielňa na drevené okná', 'Mária Šoltésová', '9 minút'],
];

export function Magazine() {
  const [tab, setTab] = useState('nove');
  const [mail, setMail] = useState('');
  const list = (
    <ol className="grid">
      {stories.map(([topic, title, author, length], index) => (
        <li key={title} className="grid gap-x-6 gap-y-1 border-t border-text py-5 md:grid-cols-[4rem_9rem_minmax(0,1fr)_9rem]">
          <span className="hidden font-heading text-[1.75em] leading-none md:block" aria-hidden="true">{index + 1}</span>
          <span className="text-muted">{topic}</span>
          <div><h3 className="text-[1.375em]!"><a href={`#clanok-${index + 1}`} className="underline-offset-4 hover:underline">{title}</a></h3><p className="text-muted">{author}</p></div>
          <span className="text-muted md:text-right">{length}</span>
        </li>
      ))}
    </ol>
  );
  return (
    <AppShell brand={<span className="text-[1.35em] italic">Priečelie</span>} nav={[{ href: '#cislo', label: 'Aktuálne číslo', current: true }, { href: '#archiv', label: 'Archív' }, { href: '#redakcia', label: 'Redakcia' }]} footer="Ukážková stránka s vymyslenými údajmi.">
      <div className="grid gap-14">
        <article className="grid gap-8 md:grid-cols-12">
          <h1 className="md:col-span-11">Dom, ktorý nechali starnúť</h1>
          <div className="grid content-start gap-4 text-[1.1875em] leading-relaxed md:col-span-6 md:col-start-6">
            <p>Vila nad Hornádom stojí od roku 1931. Noví majitelia ju neopravili donova. Popraskané omietky ponechali a každý zásah priznali.</p>
            <p className="text-[0.85em] text-muted">Text Zuzana Ďurišová, 18 minút čítania</p>
            <p><Link href="#clanok">Čítať celý článok</Link></p>
          </div>
          <blockquote className="font-heading text-[1.5em] leading-snug md:col-span-4 md:col-start-1 md:row-start-2">„Najťažšie bolo nechať veci tak.“</blockquote>
        </article>
        <Tabs label="Výber článkov" value={tab} onChange={setTab} items={[{ value: 'nove', label: 'Nové', content: list }, { value: 'ulozene', label: 'Uložené', content: <EmptyState title="Nemáš uložený žiadny článok" description="Pri každom článku je tlačidlo Uložiť na neskôr." /> }]} />
        <section aria-labelledby="odber" className="grid gap-5 border-y-4 border-double border-text py-8 md:grid-cols-2 md:items-end">
          <h2 id="odber">Nové číslo raz za mesiac do schránky</h2>
          <form className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-end" onSubmit={event => event.preventDefault()}>
            <TextField label="E-mail" type="email" autoComplete="email" value={mail} onChange={setMail} /><Button type="submit">Odoberať</Button>
          </form>
        </section>
      </div>
    </AppShell>
  );
}
