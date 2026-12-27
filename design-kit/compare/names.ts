export const names = ['page', 'header', 'bar', 'brand', 'nav', 'navLink', 'main', 'h1', 'h2', 'card', 'field', 'label', 'input', 'error', 'button', 'secondary', 'scroll', 'table', 'headRow', 'th', 'thNumber', 'row', 'td', 'tdNumber', 'chart', 'column', 'barItem', 'days', 'day', 'dialog', 'muted', 'actions'] as const;
export type Classes = Record<(typeof names)[number], string>;
