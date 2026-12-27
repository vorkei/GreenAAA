export type OrderItem = { id: string; name: string; quantity: number; unitPrice: number };
export type Order = { id: string; status: string; items: OrderItem[] };
