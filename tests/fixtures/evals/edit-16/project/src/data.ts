import type { Claim } from './types';

export const initialClaims: Claim[] = [
  { id: 'R1', documentNumber: '2026-001', note: 'Poškozený obal', status: 'Otevřená' },
  { id: 'R2', documentNumber: '2026-002', note: 'Vadný zip', status: 'Otevřená' },
];
