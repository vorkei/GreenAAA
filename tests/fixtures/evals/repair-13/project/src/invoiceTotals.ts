import type { Invoice } from './types';

const round = (value: number) => Math.round(value * 100) / 100;

export function invoiceTotals(invoice: Invoice) {
  const base = invoice.quantity * invoice.unitPrice;
  const withTax = base * (1 + invoice.taxRate / 100);
  const tax = withTax * invoice.taxRate / 100;
  return { base: round(base), tax: round(tax), total: round(withTax + tax) };
}
