import type { CoverParams } from '@/lib/types';
import { assetUrl } from '@/lib/asset';

/** Deterministic generated cover, rendered as inline SVG (100×100). */
export function Cover({ cover, imageUrl }: { cover: CoverParams; imageUrl?: string }) {
  if (imageUrl) return <img src={assetUrl(imageUrl)} alt="" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} />;
  const { bg, c1, c2, c3, circle, square, triangle } = cover;
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <rect width="100" height="100" fill={bg} />
      <circle cx={circle.cx} cy={circle.cy} r={circle.r} fill={c1} />
      <rect x={square.x} y={square.y} width={square.s} height={square.s} fill={c3} transform={`rotate(${square.rot} 50 50)`} />
      <polygon points={triangle.map((p) => p.join(',')).join(' ')} fill={c2} />
    </svg>
  );
}

/** readable spine-title colour for a cover ground */
export function spineInk(bg: string) {
  const n = parseInt(bg.slice(1), 16);
  const lum = (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
  return lum > 0.5 ? '#1A1A18' : '#D8D2C4';
}
