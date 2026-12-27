import type { StockRow } from './types';

export const stock: StockRow[] = [
  { item: 'Demo industrial spare part', warehouse: 'North', ordered: 5, reserved: 2, available: 12 },
  { item: 'Hex bolt', warehouse: 'South', ordered: 0, reserved: 1, available: 3 },
  { item: 'Safety gloves', warehouse: 'North', ordered: 20, reserved: 4, available: 40 },
];
