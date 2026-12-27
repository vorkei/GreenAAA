export type QuoteItem = { id: string; name: string; quantity: number; unitPrice: number };
export type Quote = { id: string; items: QuoteItem[] };
