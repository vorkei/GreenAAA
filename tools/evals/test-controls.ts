import { chromium, type Page } from '@playwright/test';
import {
  ControlMissingError,
  ControlUnrecognizedError,
  ResultMismatchError,
  amount,
  captureControls,
  chooseOption,
  clearFilter,
  closeView,
  dateValue,
  fillValue,
  installSoundProbe,
  makeContext,
  openView,
  soundPlayed,
  toggleState,
  type ControlContext,
  type Locale,
} from './browser-checks/controls';

const SYSTEM_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

type Sample = { name: string; run: (page: Page) => Promise<void> };
const samples: Sample[] = [];

function sample(name: string, run: (page: Page) => Promise<void>): void {
  samples.push({ name, run });
}

function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function equal<T>(actual: T, expected: T, message: string): void {
  if (!Object.is(actual, expected)) throw new Error(`${message}: expected ${String(expected)}, got ${String(actual)}`);
}

async function setContent(page: Page, body: string): Promise<void> {
  await page.setContent(`<!doctype html><html><head><meta charset="utf-8"></head><body>${body}</body></html>`);
}

async function contextFor(page: Page, body: string, task: RegExp, locale: Locale = 'en'): Promise<ControlContext> {
  await setContent(page, body);
  return makeContext(page, locale, await captureControls(page), task);
}

async function prepareSoundPage(page: Page, body: string): Promise<void> {
  await installSoundProbe(page);
  // Navigate once so the init script is installed before the sample app script.
  await page.goto(`data:text/html,${encodeURIComponent('<!doctype html><html><body>sound probe</body></html>')}`);
  await setContent(page, body);
}

async function expectError(type: new (...args: any[]) => Error, action: () => Promise<unknown>): Promise<Error> {
  try {
    await action();
  } catch (error) {
    if (error instanceof type) return error;
    throw new Error(`Expected ${type.name}, got ${error instanceof Error ? `${error.name}: ${error.message}` : String(error)}`);
  }
  throw new Error(`Expected ${type.name}, but the action succeeded.`);
}

sample('captureControls reads accessible roles, names and visible text', async page => {
  await setContent(page, '<h1>Worker filter</h1><button aria-label="Choose A">A</button>');
  const snapshot = await captureControls(page);
  check(snapshot.entries.some(entry => entry.role === 'button' && entry.name === 'Choose A'), 'Button role/name missing from snapshot');
  check(snapshot.raw.includes('Worker filter'), 'Visible text missing from raw snapshot');
});

sample('chooseOption select', async page => {
  const ctx = await contextFor(page, `
    <label for="worker">Worker filter</label>
    <select id="worker"><option value="all">All</option><option value="a">A</option><option value="b">B</option></select>
    <output>None</output>
    <script>
      const select = document.querySelector('select');
      select.addEventListener('change', () => { document.querySelector('output').textContent = select.value; });
    </script>`, /worker filter/i);
  await chooseOption(ctx, 'A');
  equal(await page.locator('select').inputValue(), 'a', 'select value');
  equal(await page.locator('output').innerText(), 'a', 'select change result');
});

sample('chooseOption radio', async page => {
  const ctx = await contextFor(page, `
    <fieldset><legend>Worker filter</legend>
      <label><input type="radio" name="worker" value="a">A</label>
      <label><input type="radio" name="worker" value="b">B</label>
    </fieldset><output>None</output>
    <script>
      const inputs = Array.from(document.querySelectorAll('input'));
      for (const input of inputs) input.addEventListener('change', () => {
        if (input.checked) document.querySelector('output').textContent = input.value;
      });
    </script>`, /worker filter/i);
  await chooseOption(ctx, /^A$/);
  equal(await page.locator('input').nth(0).isChecked(), true, 'radio checked');
  equal(await page.locator('output').innerText(), 'a', 'radio change result');
});

sample('chooseOption buttons', async page => {
  const ctx = await contextFor(page, `
    <div role="group" aria-label="Worker filter">
      <button type="button" aria-pressed="false">A</button>
      <button type="button" aria-pressed="false">B</button>
    </div><output>None</output>
    <script>
      const buttons = Array.from(document.querySelectorAll('button'));
      for (const button of buttons) button.addEventListener('click', () => {
        for (const item of buttons) item.setAttribute('aria-pressed', String(item === button));
        document.querySelector('output').textContent = button.textContent;
      });
    </script>`, /worker filter/i);
  await chooseOption(ctx, 'A');
  equal(await page.getByRole('button', { name: 'A', exact: true }).getAttribute('aria-pressed'), 'true', 'button pressed state');
  equal(await page.locator('output').innerText(), 'A', 'button result');
});

sample('chooseOption cards', async page => {
  const ctx = await contextFor(page, `
    <div role="group" aria-label="Worker filter">
      <article tabindex="0" aria-label="Card A">Card A</article>
      <article tabindex="0" aria-label="Card B">Card B</article>
    </div><output>None</output>
    <script>
      const cards = Array.from(document.querySelectorAll('article'));
      for (const card of cards) card.addEventListener('click', () => {
        document.querySelector('output').textContent = card.getAttribute('aria-label');
      });
    </script>`, /worker filter/i);
  await chooseOption(ctx, 'Card A');
  equal(await page.locator('output').innerText(), 'Card A', 'card result');
});

sample('chooseOption checkbox', async page => {
  const ctx = await contextFor(page, `
    <fieldset><legend>Worker filter</legend>
      <label><input type="checkbox" name="worker" value="a">A</label>
      <label><input type="checkbox" name="worker" value="b">B</label>
    </fieldset>`, /worker filter/i);
  await chooseOption(ctx, 'A');
  equal(await page.locator('input').nth(0).isChecked(), true, 'checkbox checked');
  equal(await page.locator('input').nth(1).isChecked(), false, 'other checkbox unchanged');
});

sample('chooseOption scoped duplicate buttons', async page => {
  const ctx = await contextFor(page, `
    <ul><li><button id="first">Save</button></li><li><button id="second">Save</button></li></ul><output></output>
    <script>
      document.querySelector('#first').addEventListener('click', () => { document.querySelector('output').textContent = 'first'; });
      document.querySelector('#second').addEventListener('click', () => { document.querySelector('output').textContent = 'second'; });
    </script>`, /save/i);
  await chooseOption(ctx, /save/i, page.locator('li').nth(1));
  equal(await page.locator('output').innerText(), 'second', 'scoped choose result');
});

sample('clearFilter localized All radio', async page => {
  const ctx = await contextFor(page, `
    <fieldset><legend>Worker filter</legend>
      <label><input type="radio" name="filter" value="a" checked>A</label>
      <label><input type="radio" name="filter" value="all">Všetci</label>
    </fieldset>`, /worker filter/i, 'sk');
  await clearFilter(ctx, /^Všetci$/);
  equal(await page.locator('input').nth(0).isChecked(), false, 'old filter cleared');
  equal(await page.locator('input').nth(1).isChecked(), true, 'All radio checked');
});

sample('clearFilter All select option', async page => {
  const ctx = await contextFor(page, `
    <label for="filter">Worker filter</label>
    <select id="filter"><option value="a" selected>A</option><option value="all">All</option></select>`, /worker filter/i);
  await clearFilter(ctx, /^All$/);
  equal(await page.locator('select').inputValue(), 'all', 'All select value');
});

sample('clearFilter clear button', async page => {
  const ctx = await contextFor(page, `
    <div role="group" aria-label="Worker filter">
      <button type="button" aria-pressed="true">A</button>
      <button type="button">Zrušiť filter</button>
    </div><output>Filtered</output>
    <script>
      const buttons = Array.from(document.querySelectorAll('button'));
      buttons[1].addEventListener('click', () => {
        buttons[0].setAttribute('aria-pressed', 'false');
        document.querySelector('output').textContent = 'All';
      });
    </script>`, /worker filter/i, 'sk');
  await clearFilter(ctx);
  equal(await page.locator('output').innerText(), 'All', 'clear button result');
  equal(await page.getByRole('button', { name: 'A', exact: true }).getAttribute('aria-pressed'), 'false', 'clear button state');
});

sample('clearFilter repeated active filter click', async page => {
  const ctx = await contextFor(page, `
    <div role="group" aria-label="Worker filter">
      <button type="button" aria-pressed="true">A</button>
      <button type="button" aria-pressed="false">B</button>
    </div><output>Filtered</output>
    <script>
      const buttons = Array.from(document.querySelectorAll('button'));
      for (const button of buttons) button.addEventListener('click', () => {
        const active = button.getAttribute('aria-pressed') === 'true';
        button.setAttribute('aria-pressed', String(!active));
        document.querySelector('output').textContent = active ? 'All' : 'Filtered';
      });
    </script>`, /worker filter/i);
  await clearFilter(ctx);
  equal(await page.getByRole('button', { name: 'A', exact: true }).getAttribute('aria-pressed'), 'false', 'active filter toggled off');
  equal(await page.locator('output').innerText(), 'All', 'active filter result');
});

sample('fillValue spinbutton', async page => {
  const ctx = await contextFor(page, '<label>Discount percent <input type="number" value="0"></label>', /discount percent/i);
  await fillValue(ctx, 10);
  equal(await page.locator('input').inputValue(), '10', 'spinbutton value');
});

sample('fillValue searchbox', async page => {
  const ctx = await contextFor(page, '<label>Search clients <input type="search"></label>', /search clients/i);
  await fillValue(ctx, 'sip');
  equal(await page.locator('input').inputValue(), 'sip', 'searchbox value');
});

sample('fillValue scoped duplicate labels', async page => {
  const ctx = await contextFor(page, '<ul><li><label>Quantity <input value="2"></label></li><li><label>Quantity <input value="2"></label></li></ul>', /quantity/i);
  await fillValue(ctx, 3, page.locator('li').nth(1));
  equal(await page.locator('input').nth(0).inputValue(), '2', 'original scoped value');
  equal(await page.locator('input').nth(1).inputValue(), '3', 'copy scoped value');
});

sample('fillValue slider with keyboard', async page => {
  const ctx = await contextFor(page, '<label>Discount percent <input type="range" min="0" max="20" step="5" value="0"></label>', /discount percent/i);
  await fillValue(ctx, 10);
  equal(await page.locator('input').inputValue(), '10', 'slider value');
});

sample('toggleState native checked', async page => {
  const ctx = await contextFor(page, `
    <label for="sound">Zvuk</label><input id="sound" type="checkbox" checked>
    <output>on</output>
    <script>
      const input = document.querySelector('input');
      input.addEventListener('change', () => { document.querySelector('output').textContent = input.checked ? 'on' : 'off'; });
    </script>`, /zvuk/i, 'sk');
  equal(await toggleState(ctx, false), false, 'native checkbox off result');
  equal(await page.locator('input').isChecked(), false, 'native checkbox off state');
  equal(await toggleState(ctx, true), true, 'native checkbox on result');
  equal(await page.locator('input').isChecked(), true, 'native checkbox on state');
});

sample('toggleState aria-checked switch', async page => {
  const ctx = await contextFor(page, `
    <button type="button" role="switch" aria-checked="true" aria-label="Zvuk">Zvuk</button>
    <script>
      const button = document.querySelector('button');
      button.addEventListener('click', () => button.setAttribute('aria-checked', String(button.getAttribute('aria-checked') !== 'true')));
    </script>`, /zvuk/i, 'sk');
  equal(await toggleState(ctx, false), false, 'aria-checked off result');
  equal(await page.getByRole('switch').getAttribute('aria-checked'), 'false', 'aria-checked off state');
});

sample('toggleState aria-pressed button', async page => {
  const ctx = await contextFor(page, `
    <button type="button" aria-pressed="true">Sound</button>
    <script>
      const button = document.querySelector('button');
      button.addEventListener('click', () => button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true')));
    </script>`, /sound/i);
  equal(await toggleState(ctx, false), false, 'aria-pressed off result');
  equal(await page.getByRole('button', { name: 'Sound', exact: true }).getAttribute('aria-pressed'), 'false', 'aria-pressed off state');
});

sample('toggleState Zapnúť and Vypnúť text', async page => {
  const ctx = await contextFor(page, `
    <button type="button">Zapnúť zvuk</button><output>off</output>
    <script>
      const button = document.querySelector('button');
      button.addEventListener('click', () => {
        const turningOn = button.textContent.includes('Zapnúť');
        button.textContent = turningOn ? 'Vypnúť zvuk' : 'Zapnúť zvuk';
        document.querySelector('output').textContent = turningOn ? 'on' : 'off';
      });
    </script>`, /zvuk/i, 'sk');
  equal(await toggleState(ctx, true), true, 'text toggle on result');
  equal(await page.locator('output').innerText(), 'on', 'text toggle on state');
  equal(await toggleState(ctx, false), false, 'text toggle off result');
  equal(await page.locator('output').innerText(), 'off', 'text toggle off state');
});

sample('toggleState broken result is ResultMismatchError', async page => {
  const ctx = await contextFor(page, '<button type="button" aria-pressed="false">Sound</button>', /sound/i);
  await expectError(ResultMismatchError, () => toggleState(ctx, true));
});

sample('openView and closeView dialog with Print and Close', async page => {
  const ctx = await contextFor(page, `
    <button id="open-preview" type="button">Preview O1</button>
    <dialog aria-label="Preview O1"><p>Document O1</p><button id="print-preview" type="button">Print</button><button id="close-preview" type="button">Close</button></dialog>
    <script>
      const dialog = document.querySelector('dialog');
      document.querySelector('#open-preview').addEventListener('click', () => dialog.showModal());
      document.querySelector('#close-preview').addEventListener('click', () => dialog.close());
    </script>`, /preview/i);
  const opened = await openView(ctx, /Preview O1/);
  equal(opened, page, 'dialog page');
  equal(await page.locator('dialog').getAttribute('open'), '', 'dialog open state');
  await closeView(ctx, /Preview O1/);
  equal(await page.locator('dialog').getAttribute('open'), null, 'dialog close state');
});

sample('openView and closeView panel with Späť', async page => {
  const ctx = await contextFor(page, `
    <button id="open-panel" type="button" aria-label="Open Details panel">Open</button>
    <section aria-label="Details panel" hidden><p>Panel content</p><button id="back-panel" type="button">Späť</button></section>
    <script>
      const panel = document.querySelector('section');
      document.querySelector('#open-panel').addEventListener('click', () => { panel.hidden = false; });
      document.querySelector('#back-panel').addEventListener('click', () => { panel.hidden = true; });
    </script>`, /panel/i, 'sk');
  await openView(ctx, /Details panel/);
  equal(await page.locator('section').evaluate(panel => (panel as HTMLElement).hidden), false, 'panel open state');
  await closeView(ctx, /Details panel/);
  equal(await page.locator('section').evaluate(panel => (panel as HTMLElement).hidden), true, 'panel close state');
});

sample('openView and closeView with Escape and without clicking Print', async page => {
  const ctx = await contextFor(page, `
    <button id="open-escape" type="button" aria-label="Open Escape panel">Open</button>
    <section aria-label="Escape panel" hidden><p>Escape content</p><button type="button">Print</button></section>
    <script>
      const panel = document.querySelector('section');
      document.querySelector('#open-escape').addEventListener('click', () => { panel.hidden = false; });
      document.addEventListener('keydown', event => { if (event.key === 'Escape') panel.hidden = true; });
    </script>`, /panel/i);
  await openView(ctx, /Escape panel/);
  await closeView(ctx, /Escape panel/);
  equal(await page.locator('section').evaluate(panel => (panel as HTMLElement).hidden), true, 'Escape close state');
});

sample('closeView Cancel link', async page => {
  const ctx = await contextFor(page, `
    <dialog open aria-label="Preview"><a href="#cancel" id="cancel">Cancel</a></dialog>
    <script>document.querySelector('#cancel').addEventListener('click', event => { event.preventDefault(); document.querySelector('dialog').close(); });</script>`, /preview/i);
  await closeView(ctx, /preview/i);
  equal(await page.locator('dialog').evaluate(dialog => (dialog as HTMLDialogElement).open), false, 'Cancel closes dialog');
});

sample('openView and closeView popup', async page => {
  const ctx = await contextFor(page, `
    <button id="open-popup" type="button" aria-label="Open popup">Open popup</button>
    <script>
      document.querySelector('#open-popup').addEventListener('click', () => {
        const popup = window.open('about:blank', '_blank');
        if (popup) {
          popup.document.write('<p>Popup view</p><button id="close-popup" type="button">Close popup</button>');
          popup.document.close();
          popup.document.querySelector('#close-popup').addEventListener('click', () => popup.close());
        }
      });
    </script>`, /popup/i);
  const popup = await openView(ctx, /Open popup/);
  check(popup !== page, 'Expected a separate popup Page');
  await closeView(ctx, /Popup/);
  equal(popup.isClosed(), true, 'popup close state');
});

sample('soundPlayed HTMLMediaElement.play', async page => {
  await prepareSoundPage(page, `
    <audio></audio><button type="button">Play audio</button>
    <script>document.querySelector('button').addEventListener('click', () => { void document.querySelector('audio').play(); });</script>`);
  await page.getByRole('button', { name: 'Play audio' }).click();
  equal(await soundPlayed(page), 1, 'HTMLAudio play count');
});

sample('soundPlayed OscillatorNode.start', async page => {
  await prepareSoundPage(page, `
    <button type="button">Play oscillator</button>
    <script>
      document.querySelector('button').addEventListener('click', () => {
        const Context = window.AudioContext || window.webkitAudioContext;
        const audioContext = new Context();
        const oscillator = audioContext.createOscillator();
        oscillator.start();
      });
    </script>`);
  await page.getByRole('button', { name: 'Play oscillator' }).click();
  equal(await soundPlayed(page), 1, 'Oscillator start count');
});

sample('soundPlayed AudioBufferSourceNode.start', async page => {
  await prepareSoundPage(page, `
    <button type="button">Play buffer</button>
    <script>
      document.querySelector('button').addEventListener('click', () => {
        const Context = window.AudioContext || window.webkitAudioContext;
        const audioContext = new Context();
        const source = audioContext.createBufferSource();
        source.buffer = audioContext.createBuffer(1, 1, 44100);
        source.start();
      });
    </script>`);
  await page.getByRole('button', { name: 'Play buffer' }).click();
  equal(await soundPlayed(page), 1, 'BufferSource start count');
});

sample('soundPlayed without probe is ControlUnrecognizedError', async page => {
  await setContent(page, '<p>No sound probe</p>');
  await expectError(ControlUnrecognizedError, () => soundPlayed(page));
});

sample('amount and dateValue compare values in visible samples', async page => {
  await setContent(page, `
    <p>50 €</p><p>50.00 €</p><p>50,00 €</p><p>1\u00a0234,50 €</p>
    <p>2026-03-04</p><p>4. 3. 2026</p><p>March 4, 2026</p>`);
  const lines = await page.locator('p').allInnerTexts();
  equal(amount(lines[0]), 50, 'integer amount');
  equal(amount(lines[1]), 50, 'dot amount');
  equal(amount(lines[2]), 50, 'comma amount');
  equal(amount(lines[3], 'sk'), 1234.5, 'NBSP thousands amount');
  const expectedDay = Date.UTC(2026, 2, 4);
  equal(dateValue(lines[4]), expectedDay, 'ISO date');
  equal(dateValue(lines[5], 'sk'), expectedDay, 'localized date');
  equal(dateValue(lines[6], 'en'), expectedDay, 'English date');
});

sample('missing new control is ControlMissingError', async page => {
  const ctx = await contextFor(page, '<button type="button">Existing</button>', /missing/i);
  await expectError(ControlMissingError, () => chooseOption(ctx, 'Missing'));
});

sample('new unknown control is ControlUnrecognizedError with role and name', async page => {
  await setContent(page, '<button type="button">Existing</button>');
  const baseline = await captureControls(page);
  await page.evaluate(() => {
    const button = document.createElement('button');
    button.textContent = 'Mystery';
    document.body.append(button);
  });
  const ctx = makeContext(page, 'en', baseline, /missing/i);
  const error = await expectError(ControlUnrecognizedError, () => chooseOption(ctx, 'Missing'));
  check(error.message.includes('button') && error.message.includes('Mystery'), 'Unrecognized error must list role and name');
});

sample('ambiguous candidates are ControlUnrecognizedError', async page => {
  const ctx = await contextFor(page, `
    <div role="group" aria-label="Worker filter"><button type="button">A</button><button type="button">A</button></div>`, /worker filter/i);
  await expectError(ControlUnrecognizedError, () => chooseOption(ctx, 'A'));
});

async function main(): Promise<void> {
  const browser = await chromium.launch({ headless: true, executablePath: SYSTEM_CHROME, args: ['--no-sandbox'] });
  let passed = 0;
  try {
    for (const item of samples) {
      const context = await browser.newContext();
      const page = await context.newPage();
      page.setDefaultTimeout(2500);
      try {
        await item.run(page);
        passed += 1;
        console.log(`PASS ${item.name}`);
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
  console.log(`PASS count=${passed}/${samples.length}`);
}

main().catch(error => {
  console.error(`FAIL ${error instanceof Error ? `${error.name}: ${error.message}` : String(error)}`);
  process.exitCode = 1;
});
