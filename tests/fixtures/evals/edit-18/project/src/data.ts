import type { Ticket } from './types';

export const initialTickets: Ticket[] = [
  { id: 'T1', subject: 'Login page returns an error', priority: 'high', status: 'open' },
  { id: 'T2', subject: 'Question about an invoice', priority: 'low', status: 'open' },
  { id: 'T3', subject: 'Broken link in the footer', priority: 'high', status: 'closed' },
];
