import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
// @ts-expect-error plain script without types
import { tokensCss } from '../scripts/write-tokens.mjs';

type Theme = Record<'bg' | 'surface' | 'text' | 'muted' | 'border' | 'accent' | 'accentText' | 'danger' | 'focus', string>;
const root = new URL('../src/', import.meta.url);
const tokens = JSON.parse(readFileSync(new URL('tokens.json', root), 'utf8')) as { styles: Record<string, { light: Theme; dark: Theme; type: { h1: string }; space: string; radius: { control: string; card: string }; font: { heading: string } }> };

export function contrast(first: string, second: string): number {
  const light = (hex: string) => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255)
    .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
    .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
  const [high, low] = [light(first), light(second)].sort((a, b) => b - a);
  return (high + 0.05) / (low + 0.05);
}

test('the contrast formula matches known values', () => {
  expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
  expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
});

test('the stylesheet matches tokens.json', () => {
  expect(readFileSync(new URL('tokens.css', root), 'utf8')).toBe(tokensCss(tokens));
});

test('there are six styles that differ in more than the accent', () => {
  const styles = Object.values(tokens.styles);
  expect(styles).toHaveLength(6);
  const shape = styles.map(style => [style.type.h1, style.space, style.radius.control, style.radius.card, style.font.heading].join('|'));
  expect(new Set(shape).size).toBe(6);
  expect(new Set(styles.map(style => style.light.accent)).size).toBe(6);
});

for (const [id, style] of Object.entries(tokens.styles)) for (const theme of ['light', 'dark'] as const) {
  test(`contrast ${id} ${theme}`, () => {
    const color = style[theme];
    for (const base of [color.bg, color.surface]) {
      for (const name of ['text', 'muted', 'danger'] as const) expect.soft(contrast(color[name], base), `${name} na ${base}`).toBeGreaterThanOrEqual(4.5);
      for (const name of ['accent', 'focus'] as const) expect.soft(contrast(color[name], base), `${name} na ${base}`).toBeGreaterThanOrEqual(3);
    }
    expect.soft(contrast(color.accentText, color.accent), 'text na akcente').toBeGreaterThanOrEqual(4.5);
  });
}
