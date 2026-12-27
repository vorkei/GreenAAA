import type { Order } from './types';

export function sendOrder(order: Order): Promise<Order> {
  return new Promise(resolve => window.setTimeout(() => resolve({ ...order }), 300));
}
