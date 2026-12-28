/** Ikona QR kódu v štýle ostatných ikon lišty (24 × 24, iba obrys). */
export function QrIcon({ size = 14 }: { size?: number }) {
  return (
    <svg data-icon="qr" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <path d="M14 14h3v3M21 14v.01M14 21v-.01M17.5 21H21v-3.5" />
    </svg>
  );
}
