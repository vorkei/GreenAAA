import type { Invoice } from './types';

const round = (value: number) => Math.round(value * 100) / 100;

export function invoiceTotals(invoice: Invoice) {
  const base = invoice.quantity * invoice.unitPrice;
  const tax = base * invoice.taxRate / 100;
  return { base: round(base), tax: round(tax), total: round(base + tax) };
}
