/**
 * Zdieľanie appky cez verejný odkaz a QR kód.
 * Vytvára a manažuje verejné odkazy pre klientov bez nutnosti prihlasovania.
 */

import { apiUrl } from '../../lib/api';
import { apiHeaders } from '../../lib/csrf';

export interface InstantShareResponse {
  ok: boolean;
  shareId: string;
  shareUrl: string;
  title: string;
  error?: string;
}

const CREATE_FAILED = 'Odkaz sa nepodarilo vytvoriť. Skús to znova.';

/** Chyba s textom pre používateľa; technický kód zo servera sa nezobrazuje. */
export class ShareError extends Error {}

function createMessage(status: number, code: unknown): string {
  if (code === 'share_disabled') return 'Zdieľanie zatiaľ nie je zapnuté.';
  if (status === 401) return 'Najprv sa prihlás.';
  if (status === 413) return 'Appka je na zdieľanie príliš veľká.'; // server aj nginx, ten bez JSON
  if (code === 'share_quota_exceeded') return 'Dosiahol si limit aktívnych odkazov. Niektorý zruš a skús to znova.';
  if (status === 429) return 'Priveľa pokusov, skús to o chvíľu.';
  return CREATE_FAILED;
}

export const shareErrorMessage = (error: unknown) => error instanceof ShareError ? error.message : CREATE_FAILED;

export async function createInstantShare(
  projectId: string,
  title: string,
  html: string
): Promise<InstantShareResponse> {
  const url = apiUrl('/api/share/create');
  const res = await fetch(url, {
    method: 'POST',
    credentials: 'include',
    // apiHeaders pridá X-CSRF-Token z lov_csrf cookie (auth režim ho vyžaduje).
    headers: apiHeaders(),
    body: JSON.stringify({
      projectId,
      title,
      html
    })
  });

  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new ShareError(createMessage(res.status, data?.error));
  }

  const data = (await res.json()) as InstantShareResponse;
  if (!data.ok || !data.shareUrl) throw new ShareError(CREATE_FAILED);
  // Bez LOV_APP_URL server vráti iba /p/<id>; do schránky a QR kódu patrí úplná adresa.
  return { ...data, shareUrl: new URL(data.shareUrl, window.location.origin).href };
}

/** Vlastník zruší verejný odkaz; obsah sa na serveri hneď zmaže. */
export async function revokeInstantShare(shareId: string): Promise<void> {
  const res = await fetch(apiUrl(`/api/share/${encodeURIComponent(shareId)}/revoke`), {
    method: 'POST',
    credentials: 'include',
    headers: apiHeaders()
  });
  // 404 = odkaz už neexistuje (vypršal alebo bol zrušený), cieľ je splnený.
  if (!res.ok && res.status !== 404) throw new Error(`HTTP ${res.status}`);
}

export async function getInstantShare(shareId: string) {
  const url = apiUrl(`/api/share/${encodeURIComponent(shareId)}`);
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return await res.json();
}
