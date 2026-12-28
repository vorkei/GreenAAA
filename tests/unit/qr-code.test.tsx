import { afterEach, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import jsQR from 'jsqr';
import { QRCodeSvg } from '../../src/components/QRCodeSvg';

afterEach(() => cleanup());

const MARGIN = 40;
const DARK_PAGE = 0x17;

/** Vykreslí obdĺžniky zo SVG na tmavé pozadie aplikácie, aby čítačka videla to isté čo fotoaparát. */
function scan(value: string) {
  const { container } = render(<QRCodeSvg value={value} size={150} />);
  const svg = container.querySelector('svg')!;
  const [, , units] = svg.getAttribute('viewBox')!.split(' ').map(Number);
  const inner = 640, side = inner + 2 * MARGIN, scale = inner / units;
  const pixels = new Uint8ClampedArray(side * side * 4).fill(DARK_PAGE);
  for (const rect of svg.querySelectorAll('rect')) {
    const at = (name: string) => Math.round(Number(rect.getAttribute(name) ?? 0) * scale);
    const end = (from: string, length: string) => Math.min(inner, Math.round((Number(rect.getAttribute(from) ?? 0) + Number(rect.getAttribute(length))) * scale));
    const shade = parseInt(rect.getAttribute('fill')!.slice(1, 3), 16);
    for (let y = at('y'); y < end('y', 'height'); y++) for (let x = at('x'); x < end('x', 'width'); x++) {
      pixels.fill(shade, ((y + MARGIN) * side + x + MARGIN) * 4, ((y + MARGIN) * side + x + MARGIN) * 4 + 3);
    }
  }
  for (let i = 3; i < pixels.length; i += 4) pixels[i] = 255;
  return jsQR(pixels, side, side)?.data ?? null;
}

const address = (length: number) => 'https://a.test/p/sh_'.slice(0, length).padEnd(length, 'Ab3xY9_k');

it.each([16, 31, 73, 200])('čítačka prečíta adresu s dĺžkou %i znakov', length => {
  const value = address(length);
  expect(value).toHaveLength(length);
  expect(scan(value)).toBe(value);
});

it('čítačka prečíta text so slovenskou diakritikou', () => {
  const value = 'https://a.test/p/kaderníctvo-ľúbivé-účesy-žltý-kôň';
  expect(scan(value)).toBe(value);
});

it('má okolo kódu biely okraj aspoň štyri moduly', () => {
  const { container } = render(<QRCodeSvg value={address(31)} />);
  const units = Number(container.querySelector('svg')!.getAttribute('viewBox')!.split(' ')[2]);
  const dark = [...container.querySelectorAll('rect')].filter(rect => rect.getAttribute('fill') !== '#ffffff');
  const left = Math.min(...dark.map(rect => Number(rect.getAttribute('x'))));
  const right = Math.max(...dark.map(rect => Number(rect.getAttribute('x')) + Number(rect.getAttribute('width'))));
  // Rohová značka má sedem modulov, takže prvý tmavý riadok v rohu udáva veľkosť modulu.
  const corner = dark.filter(rect => Number(rect.getAttribute('y')) === Math.min(...dark.map(item => Number(item.getAttribute('y')))));
  const row = corner.map(rect => [Number(rect.getAttribute('x')), Number(rect.getAttribute('width'))]).sort((a, b) => a[0] - b[0]);
  let edge = row[0][0];
  for (const [x, width] of row) if (x <= edge + 0.01) edge = Math.max(edge, x + width);
  const cell = (edge - left) / 7;
  expect(left / cell).toBeGreaterThanOrEqual(3.99);
  expect((units - right) / cell).toBeGreaterThanOrEqual(3.99);
});
