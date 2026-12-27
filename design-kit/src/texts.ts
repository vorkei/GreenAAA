import { createContext, useContext } from 'react';

/** Default texts are Slovak. Another language is one object passed to KitTexts.Provider. */
export const sk = {
  loading: 'Načítava sa…', retry: 'Skúsiť znova', close: 'Zavrieť', cancel: 'Zrušiť', required: 'povinné',
  noOptions: 'Žiadne možnosti', loadFailed: 'Nepodarilo sa načítať.', saveFailed: 'Zmena sa neuložila, vrátili sme pôvodný stav.',
  unavailable: 'Nedostupné', external: '(otvorí sa v novej karte)', noDate: 'Bez dátumu',
  characters: (used: number, max: number) => `${used} z ${max} znakov`,
  formErrors: (count: number) => count === 1 ? 'Oprav 1 pole' : count < 5 ? `Oprav ${count} polia` : `Oprav ${count} polí`,
  sending: 'Odosiela sa…', empty: 'Zatiaľ tu nič nie je.', noMatches: 'Nič sme nenašli.',
  sortBy: (column: string) => `Zoradiť podľa: ${column}`, selectRow: (name: string) => `Vybrať ${name}`, selectAll: 'Vybrať všetko',
  pages: 'Stránkovanie', previous: 'Predchádzajúca', next: 'Ďalšia', pageOf: (page: number, total: number) => `Strana ${page} z ${total}`,
  searching: 'Hľadá sa…', clear: 'Vymazať hľadanie', failed: 'Zlyhalo', menu: 'Menu', mainMenu: 'Hlavné menu', skip: 'Preskočiť na obsah',
  chartData: 'Zobraziť údaje v tabuľke', value: 'Hodnota', up: 'rast', down: 'pokles', same: 'bez zmeny',
};
export type Texts = typeof sk;
export const KitTexts = createContext<Texts>(sk);
export const useTexts = () => useContext(KitTexts);
