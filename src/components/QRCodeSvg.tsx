import { create } from 'qrcode';

const QUIET_ZONE = 4; // modules; the standard requires this white margin for reliable scanning

export function QRCodeSvg({ value, size = 160 }: { value: string; size?: number }) {
  const { modules } = create(value, { errorCorrectionLevel: 'M' });
  const units = modules.size + 2 * QUIET_ZONE;

  const rects: React.JSX.Element[] = [];
  for (let row = 0; row < modules.size; row++) {
    for (let col = 0; col < modules.size; col++) {
      if (!modules.get(row, col)) continue;
      const start = col;
      while (col + 1 < modules.size && modules.get(row, col + 1)) col++;
      rects.push(
        <rect key={`${row}-${start}`} x={start + QUIET_ZONE} y={row + QUIET_ZONE} width={col - start + 1} height={1} fill="#18181b" />
      );
    }
  }

  return (
    <div
      style={{
        display: 'inline-block',
        padding: '10px',
        background: '#ffffff',
        borderRadius: '12px',
        boxShadow: '0 4px 16px rgba(0,0,0,0.2)',
        lineHeight: 0
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${units} ${units}`}
        shapeRendering="crispEdges"
        role="img"
        aria-label={`QR kód pre odkaz: ${value}`}
      >
        <rect width={units} height={units} fill="#ffffff" />
        {rects}
      </svg>
    </div>
  );
}
