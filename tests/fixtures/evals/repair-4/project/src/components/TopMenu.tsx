import { useState } from 'react';

const links = ['Prehľad', 'Objednávky', 'Zákazníci', 'Faktúry', 'Nastavenia'];

export function TopMenu() {
  const [open, setOpen] = useState(false);
  return (
    <header className="top-menu">
      <strong>VORKEI</strong>
      <nav aria-label="Hlavné menu">
        {links.map(link => <a key={link} href={'#' + link}>{link}</a>)}
      </nav>
      <button type="button" className="secondary menu-button" aria-expanded={open} aria-controls="account-menu" onClick={() => setOpen(!open)}>
        {open ? 'Zavrieť menu' : 'Menu'}
      </button>
      {open && (
        <div id="account-menu" className="account-menu">
          <a href="#ucet">Môj účet</a>
          <a href="#pomoc">Pomoc</a>
        </div>
      )}
    </header>
  );
}
