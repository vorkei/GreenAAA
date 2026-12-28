import { createContext } from 'react';

export interface Account { email: string; onSignedOut: () => void }
/** Prihlásený účet. null = server beží bez prihlásenia. */
export const AccountContext = createContext<Account | null>(null);
/** Dve písmená do krúžku pri účte, z časti e-mailu pred zavináčom. */
export const initials = (email: string) => (email.split('@')[0].replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2) || '?').toUpperCase();
