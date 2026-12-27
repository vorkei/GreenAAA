import type { Order } from './types';

export const initialOrders: Order[] = [
  { id: 'O1', status: 'Prijatá', items: [{ id: 'P1', name: 'Stolička', quantity: 2, unitPrice: 25 }] },
  { id: 'O2', status: 'Prijatá', items: [{ id: 'P2', name: 'Stôl', quantity: 1, unitPrice: 80 }] },
];
