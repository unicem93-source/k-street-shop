import { useId, type ReactNode } from 'react';
import type { Product, SkirtShape, TeeFit } from '../data/products';
import {
  colourHex,
  defaultConfig,
  describeCustom,
  normalizeText,
  type CustomConfig,
  type DesignId,
  type HemId,
  type PrintStyleId,
  type SleeveId,
  type WaistId,
} from '../lib/customizer';
import { PlacedMotif } from './designs';

// All garments share one coordinate system: 300 wide × 320 tall, drawn like a flat-lay product photo.
// Each drawing is built in layers: shadow → fabric colour → print → construction details → light → texture.
export const VIEWBOX = '0 0 300 320';
const W = 300;
const H = 320;

const OUTLINE = 'rgba(20, 18, 40, 0.30)';
const STITCH = 'rgba(20, 18, 40, 0.30)';
const DARK = '#1a1626';

// ---------------------------------------------------------------- Colour helpers

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Blends colour a towards colour b by t (0 = a, 1 = b). */
export function mix(a: string, b: string, t: number): string {
  const [r1, g1, b1] = rgb(a);
  const [r2, g2, b2] = rgb(b);
  const ch = (x: number, y: number) => Math.round(x + (y - x) * t).toString(16).padStart(2, '0');
  return `#${ch(r1, r2)}${ch(g1, g2)}${ch(b1, b2)}`;
}

function luminance(hex: string): number {
  const [r, g, b] = rgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

const isDark = (hex: string) => luminance(hex) < 0.52;

/** Print / text ink: dark on light fabric, butter-yellow on dark fabric. */
export const inkFor = (hex: string) => (isDark(hex) ? '#ffe08a' : '#2a2540');

/** Contrast trim (hem band, waistband, bow): cream on dark fabric, inky navy on light fabric. */
export const contrastFor = (hex: string) => (isDark(hex) ? '#f4efe6' : '#2b2d42');

/** Mirrors a left-side path onto the right side (x → 300 − x). Works on absolute "x y" pairs. */
const mirror = (d: string) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => `${W - Number(x)} ${y}`);

/** A safe id prefix for url(#…) references (React ids can contain characters like ":"). */
function useSvgId(prefix: string) {
  return `${prefix}-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
}

// ---------------------------------------------------------------- Shared light, shadow and texture

/** Filters and gradients used by every garment. Ids are prefixed so many drawings can share one page. */
function SharedDefs({ uid }: { uid: string }) {
  return (
    <defs>
      {/* the garment lying on a surface */}
      <filter id={`${uid}-shadow`} x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#2a1f3d" floodOpacity="0.22" />
      </filter>
      {/* small raised parts: buttons, belts, bows, lace */}
      <filter id={`${uid}-lift`} x="-20%" y="-20%" width="140%" height="160%">
        <feDropShadow dx="0" dy="1.5" stdDeviation="1.2" floodColor="#1a1626" floodOpacity="0.3" />
      </filter>
      <filter id={`${uid}-soft`} x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="3.5" />
      </filter>
      <filter id={`${uid}-blur`} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="14" />
      </filter>
      {/* fabric grain: random noise, blended over the colour */}
      <filter id={`${uid}-grain`} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.95" numOctaves="2" stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      {/* light from the top left */}
      <linearGradient id={`${uid}-light`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0.28" />
        <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
        <stop offset="0.7" stopColor={DARK} stopOpacity="0" />
        <stop offset="1" stopColor={DARK} stopOpacity="0.2" />
      </linearGradient>
      {/* edges turn away from the light, so they look rounded */}
      <linearGradient id={`${uid}-sides`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={DARK} stopOpacity="0.16" />
        <stop offset="0.16" stopColor={DARK} stopOpacity="0" />
        <stop offset="0.84" stopColor={DARK} stopOpacity="0" />
        <stop offset="1" stopColor={DARK} stopOpacity="0.18" />
      </linearGradient>
      <radialGradient id={`${uid}-brass`} cx="35%" cy="30%" r="75%">
        <stop offset="0" stopColor="#f6e2a6" />
        <stop offset="0.55" stopColor="#c99c4a" />
        <stop offset="1" stopColor="#7d5a22" />
      </radialGradient>
    </defs>
  );
}

/** Light + fabric grain, for use inside a clip path. */
function Surface({ uid, grain = 0.35 }: { uid: string; grain?: number }) {
  return (
    <g pointerEvents="none">
      <rect width={W} height={H} fill={`url(#${uid}-light)`} />
      <rect width={W} height={H} filter={`url(#${uid}-grain)`} opacity={grain} style={{ mixBlendMode: 'overlay' }} />
    </g>
  );
}

/** A soft crease: a blurred shadow line with a blurred highlight next to it. */
function Fold({ uid, d, dx = 5, strength = 1, width = 6 }: { uid: string; d: string; dx?: number; strength?: number; width?: number }) {
  return (
    <g filter={`url(#${uid}-soft)`} fill="none" strokeLinecap="round">
      <path d={d} stroke={DARK} strokeOpacity={0.14 * strength} strokeWidth={width} />
      <path d={d} transform={`translate(${dx} 0)`} stroke="#fff" strokeOpacity={0.22 * strength} strokeWidth={width * 0.7} />
    </g>
  );
}

const stitchProps = (colour = STITCH) => ({
  fill: 'none',
  stroke: colour,
  strokeWidth: 1.1,
  strokeDasharray: '3 2.5',
  strokeLinecap: 'round' as const,
});

// ---------------------------------------------------------------- T-shirts

interface TeeGeometry {
  neck: { l: number; r: number; y: number; front: number; back: number };
  body: (bottom: number) => string;
  bottom: { crop: number; long: number };
  hemX: [number, number];
  /** Left sleeve only: the right one is mirrored. */
  sleeve: { short: string; full: string };
  /** Sleeve hem [x1, y1, x2, y2] (left), for ringer trims and stitching. */
  sleeveHem: { short: number[]; full: number[] };
  sleeveStitch: { short: number[]; full: number[] };
  sleeveFold: { short: string; full: string };
  armholeStitch: string;
  folds: (bottom: number) => string[];
  chest: { cx: number; cy: number; s: number };
  textY: { crop: number; long: number };
  textWidth: number;
}

const TEE: Record<TeeFit, TeeGeometry> = {
  // Boxy, dropped shoulders.
  oversized: {
    neck: { l: 120, r: 180, y: 36, front: 60, back: 45 },
    body: (b) => {
      const mid = Math.round((136 + b) / 2);
      return `M120 36 Q150 60 180 36 L230 56 Q226 96 224 136 Q222 ${mid} 228 ${b} Q150 ${b + 6} 72 ${b} Q78 ${mid} 76 136 Q74 96 70 56 Z`;
    },
    bottom: { crop: 206, long: 292 },
    hemX: [72, 228],
    sleeve: {
      short: 'M70 56 Q48 70 30 106 Q40 128 54 146 Q66 140 78 134 Z',
      full: 'M70 56 Q44 76 34 118 Q26 190 22 262 Q36 268 50 268 Q58 200 78 134 Z',
    },
    sleeveHem: { short: [30, 106, 54, 146], full: [22, 262, 50, 268] },
    sleeveStitch: { short: [35, 102, 59, 141], full: [23, 255, 51, 261] },
    sleeveFold: { short: 'M62 68 Q50 96 46 126', full: 'M60 72 Q44 150 38 250' },
    armholeStitch: 'M75 58 Q79 96 81 133',
    folds: (b) => [`M98 150 Q106 ${Math.round((150 + b) / 2)} 100 ${b - 8}`, 'M82 140 Q102 150 120 172'],
    chest: { cx: 150, cy: 120, s: 1 },
    textY: { crop: 188, long: 206 },
    textWidth: 116,
  },
  // Small, fitted "baby tee" with set-in sleeves.
  baby: {
    neck: { l: 128, r: 172, y: 42, front: 60, back: 50 },
    body: (b) => {
      const mid = Math.round((96 + b) / 2);
      return `M128 42 Q150 60 172 42 L202 52 Q196 74 198 96 Q192 ${mid} 200 ${b} Q150 ${b + 5} 100 ${b} Q108 ${mid} 102 96 Q104 74 98 52 Z`;
    },
    bottom: { crop: 196, long: 276 },
    hemX: [100, 200],
    sleeve: {
      short: 'M98 52 Q80 58 66 84 Q74 96 84 104 Q94 98 104 96 Z',
      full: 'M98 52 Q78 62 70 92 Q62 170 58 250 Q70 256 80 254 Q88 170 104 96 Z',
    },
    sleeveHem: { short: [66, 84, 84, 104], full: [58, 250, 80, 254] },
    sleeveStitch: { short: [70, 80, 88, 100], full: [59, 244, 81, 248] },
    sleeveFold: { short: 'M90 60 Q80 74 78 90', full: 'M88 64 Q74 160 68 244' },
    armholeStitch: 'M101 55 Q107 75 105 95',
    folds: (b) => [`M114 110 Q120 ${Math.round((110 + b) / 2)} 114 ${b - 6}`, 'M104 100 Q118 108 128 124'],
    chest: { cx: 150, cy: 116, s: 0.8 },
    textY: { crop: 178, long: 196 },
    textWidth: 84,
  },
};

interface TeeProps {
  uid: string;
  product: Product & { art: { kind: 'tee' } };
  fill: string;
  sleeve: SleeveId;
  design: DesignId;
  text: string;
}

function Tee({ uid, product, fill, sleeve, design, text }: TeeProps) {
  const art = product.art;
  const g = TEE[art.fit];
  const bottom = sleeve === 'crop' ? g.bottom.crop : g.bottom.long;
  const body = g.body(bottom);
  const kind = sleeve === 'full' ? 'full' : 'short';
  const sleeves = [g.sleeve[kind], mirror(g.sleeve[kind])];
  const ink = inkFor(fill);
  const trim = art.detail === 'ringer' ? art.accent : fill;
  const { l, r, y, front, back } = g.neck;
  const [hx1, hx2] = g.hemX;
  const [sx1, sy1, sx2, sy2] = g.sleeveStitch[kind];
  const [tx1, ty1, tx2, ty2] = g.sleeveHem[kind];

  // Text: pick a size by length, squeeze if it would overflow the chest.
  const fontSize = text.length <= 8 ? 20 : text.length <= 14 ? 16 : 13;
  const scale = art.fit === 'baby' ? 0.85 : 1;
  const squeeze = text.length * fontSize * scale * 0.65 > g.textWidth;

  return (
    <g>
      <defs>
        <clipPath id={`${uid}-body`}>
          <path d={body} />
        </clipPath>
        <clipPath id={`${uid}-sleeves`}>
          {sleeves.map((d) => (
            <path key={d} d={d} />
          ))}
        </clipPath>
        <clipPath id={`${uid}-all`}>
          {sleeves.map((d) => (
            <path key={d} d={d} />
          ))}
          <path d={body} />
        </clipPath>
        {art.detail === 'rib' && (
          <pattern id={`${uid}-rib`} width={5} height={10} patternUnits="userSpaceOnUse">
            <rect width={1.6} height={10} fill={DARK} fillOpacity={0.13} />
            <rect x={2.6} width={1.2} height={10} fill="#fff" fillOpacity={0.16} />
          </pattern>
        )}
      </defs>

      {/* 1. shadow */}
      <g filter={`url(#${uid}-shadow)`} fill={fill}>
        {sleeves.map((d) => (
          <path key={d} d={d} />
        ))}
        <path d={body} />
      </g>

      {/* 2. sleeves (slightly behind the body, so a touch darker) */}
      <g data-testid={`sleeves-${sleeve}`}>
        {sleeves.map((d) => (
          <path key={d} d={d} fill={fill} stroke={OUTLINE} strokeWidth={1.4} strokeLinejoin="round" />
        ))}
      </g>
      <g clipPath={`url(#${uid}-sleeves)`}>
        <rect width={W} height={H} fill={DARK} fillOpacity={0.05} />
        <Fold uid={uid} d={g.sleeveFold[kind]} />
        <Fold uid={uid} d={mirror(g.sleeveFold[kind])} dx={-5} />
        {art.detail === 'ringer' && (
          <g stroke={art.accent} strokeWidth={8}>
            <line x1={tx1} y1={ty1} x2={tx2} y2={ty2} />
            <line x1={W - tx1} y1={ty1} x2={W - tx2} y2={ty2} />
          </g>
        )}
        <path d={`M${sx1} ${sy1} L${sx2} ${sy2} M${W - sx1} ${sy1} L${W - sx2} ${sy2}`} {...stitchProps()} />
      </g>

      {/* 3. body: colour, print, text */}
      <path data-testid="garment-body" d={body} fill={fill} />
      <g clipPath={`url(#${uid}-body)`}>
        {art.detail === 'varsity' && design === 'none' && (
          <g fill={art.accent} fontFamily="system-ui, sans-serif" textAnchor="middle" fontWeight={900}>
            <text x={150} y={96} fontSize={12} letterSpacing={4}>
              VARSITY
            </text>
            <text x={150} y={160} fontSize={64} stroke="#fff" strokeWidth={2} paintOrder="stroke" letterSpacing={-2}>
              07
            </text>
          </g>
        )}

        <g data-testid={`design-${design}`}>
          <PlacedMotif id={design} ink={ink} {...g.chest} />
        </g>

        {text && (
          <text
            data-testid="preview-text"
            x={150}
            y={sleeve === 'crop' ? g.textY.crop : g.textY.long}
            textAnchor="middle"
            fill={ink}
            fontSize={fontSize * scale}
            fontWeight={800}
            fontFamily="system-ui, sans-serif"
            {...(squeeze ? { textLength: g.textWidth, lengthAdjust: 'spacingAndGlyphs' } : {})}
          >
            {text}
          </text>
        )}

        {/* 4. shape and construction: rounded sides, creases, seams, double-needle hem */}
        <path d={body} fill={`url(#${uid}-sides)`} />
        {g.folds(bottom).map((d) => (
          <g key={d}>
            <Fold uid={uid} d={d} />
            <Fold uid={uid} d={mirror(d)} dx={-5} />
          </g>
        ))}
        <path d={`${g.armholeStitch} ${mirror(g.armholeStitch)}`} {...stitchProps()} />
        <path
          d={`M${hx1 + 2} ${bottom - 7} Q150 ${bottom - 1} ${hx2 - 2} ${bottom - 7} M${hx1 + 2} ${bottom - 11} Q150 ${bottom - 5} ${hx2 - 2} ${bottom - 11}`}
          {...stitchProps()}
        />
      </g>

      {art.detail === 'rib' && (
        <g clipPath={`url(#${uid}-all)`}>
          <rect width={W} height={H} fill={`url(#${uid}-rib)`} />
        </g>
      )}

      {/* inside of the back neck, care label, ribbed collar */}
      <path d={`M${l} ${y} Q150 ${back} ${r} ${y} Q150 ${front} ${l} ${y} Z`} fill={mix(fill, DARK, 0.3)} />
      <rect
        x={art.fit === 'baby' ? 145 : 143}
        y={(y + back) / 2 + 1}
        width={art.fit === 'baby' ? 10 : 14}
        height={Math.max(2.5, (front - back) / 2 - 2.5)}
        rx={1}
        fill="#fbf8f2"
        opacity={0.9}
      />
      <path d={`M${l} ${y} Q150 ${back} ${r} ${y}`} fill="none" stroke={mix(trim, DARK, 0.12)} strokeWidth={4} />
      <path d={`M${l} ${y} Q150 ${front} ${r} ${y}`} fill="none" stroke={mix(trim, DARK, 0.06)} strokeWidth={9} strokeLinecap="round" />
      <path
        d={`M${l} ${y} Q150 ${front} ${r} ${y}`}
        fill="none"
        stroke={DARK}
        strokeOpacity={0.14}
        strokeWidth={7}
        strokeDasharray="0.8 1.8"
      />
      <path d={`M${l + 2} ${y + 4} Q150 ${front + 4} ${r - 2} ${y + 4}`} {...stitchProps()} />

      {art.detail === 'bow' && (
        <g filter={`url(#${uid}-lift)`}>
          <PlacedMotif id="ribbon" ink={art.accent} cx={150} cy={front + 4} s={0.28} />
        </g>
      )}

      {/* 5. light and fabric texture over everything */}
      <g clipPath={`url(#${uid}-all)`}>
        <Surface uid={uid} />
      </g>
      <path d={body} fill="none" stroke={OUTLINE} strokeWidth={1.4} strokeLinejoin="round" />
    </g>
  );
}

// ---------------------------------------------------------------- Midi skirts (knee-length)

interface SkirtGeometry {
  body: string;
  waist: [number, number];
  waistY: [number, number];
  /** Hem from l to r at height y, dipping by `sag` in the middle. */
  hem: { l: number; r: number; y: number; sag: number };
}

const pleatTop = (i: number) => 100 + i * 10;
const pleatBottom = (i: number) => 52 + i * 19.6;
/** Pleated hems zig-zag: folds in front sit lower than folds behind. */
const pleatHemY = (i: number) => (i % 2 ? 300 : 294);
const PLEATED_BODY = `M100 48 L200 48 L248 294 ${Array.from({ length: 11 }, (_, k) => `L${pleatBottom(10 - k)} ${pleatHemY(10 - k)}`).join(' ')} Z`;
const SLIP_BODY = 'M106 40 L194 40 Q198 160 226 294 Q150 306 74 294 Q102 160 106 40 Z';

const SKIRT: Record<SkirtShape, SkirtGeometry> = {
  pleated: { body: PLEATED_BODY, waist: [98, 202], waistY: [30, 48], hem: { l: 52, r: 248, y: 297, sag: 0 } },
  check: { body: PLEATED_BODY, waist: [98, 202], waistY: [30, 48], hem: { l: 52, r: 248, y: 297, sag: 0 } },
  'denim-button': {
    body: 'M102 48 L198 48 Q214 170 238 294 Q150 304 62 294 Q86 170 102 48 Z',
    waist: [100, 200],
    waistY: [30, 48],
    hem: { l: 62, r: 238, y: 294, sag: 5 },
  },
  // Gently flared, with a short off-centre slit so it reads as a skirt, not trousers.
  'denim-slit': {
    body: 'M104 48 L196 48 Q208 170 222 294 L184 295 L180 254 L176 296 L78 294 Q92 170 104 48 Z',
    waist: [102, 198],
    waistY: [30, 48],
    hem: { l: 78, r: 222, y: 295, sag: 0 },
  },
  slip: { body: SLIP_BODY, waist: [104, 196], waistY: [32, 48], hem: { l: 74, r: 226, y: 294, sag: 6 } },
  'lace-slip': { body: SLIP_BODY, waist: [104, 196], waistY: [32, 48], hem: { l: 74, r: 226, y: 294, sag: 6 } },
};

type Hem = SkirtGeometry['hem'];

/** Height of the hem at x (the hem is a gentle curve). */
function hemAt(h: Hem, x: number): number {
  const t = Math.min(1, Math.max(0, (x - h.l) / (h.r - h.l)));
  return h.y + 4 * h.sag * t * (1 - t);
}

/** A line following the hem, shifted by dy (negative = higher up the skirt). */
const hemLine = (h: Hem, dy: number, pad = 0) =>
  `M${h.l - pad} ${h.y + dy} Q150 ${h.y + 2 * h.sag + dy} ${h.r + pad} ${h.y + dy}`;

function printPositions(style: PrintStyleId, h: Hem, aboveBand: boolean) {
  const spots: { cx: number; cy: number; s: number }[] = [];
  if (style === 'large') {
    for (let row = 0; row < 4; row++)
      for (let col = 0; col < 5; col++) spots.push({ cx: 40 + col * 56 + (row % 2) * 28, cy: 90 + row * 62, s: 0.46 });
  } else if (style === 'border') {
    const n = 7;
    const step = (h.r - h.l - 24) / (n - 1);
    for (let k = 0; k < n; k++) {
      const cx = h.l + 12 + k * step;
      spots.push({ cx, cy: hemAt(h, cx) - (aboveBand ? 46 : 30), s: 0.27 });
    }
  } else {
    for (let row = 0; row < 6; row++)
      for (let col = 0; col < 6; col++) spots.push({ cx: 60 + col * 38 + (row % 2) * 19, cy: 70 + row * 44, s: 0.24 });
  }
  return spots;
}

/** Woven check: lines follow the pleats. On dark fabric the lines turn lighter so they stay visible. */
function Plaid({ colour }: { colour: string }) {
  return (
    <g fill={colour}>
      {[60, 108, 156, 204, 252].map((y) => (
        <g key={y}>
          <rect y={y} width={W} height={12} opacity={0.3} />
          <rect y={y + 22} width={W} height={2.5} opacity={0.55} />
        </g>
      ))}
      {[1, 3, 5, 7, 9].map((i) => (
        <path key={i} d={`M${pleatTop(i) + 5} 48 L${pleatBottom(i) + 9.8} 300`} stroke={colour} strokeWidth={9} opacity={0.26} />
      ))}
      {[2, 4, 6, 8].map((i) => (
        <path key={i} d={`M${pleatTop(i)} 48 L${pleatBottom(i)} 300`} stroke={mix(colour, DARK, 0.4)} strokeWidth={1.5} opacity={0.5} />
      ))}
    </g>
  );
}

/** Ruffle tier sewn under the hem, with gathers. */
function Ruffle({ uid, h, fill }: { uid: string; h: Hem; fill: string }) {
  const n = 12;
  const L = h.l - 10;
  const R = h.r + 10;
  let d = `${hemLine(h, -8)} L${R} ${hemAt(h, h.r) + 13}`;
  for (let k = n - 1; k >= 0; k--) {
    const x = L + (k * (R - L)) / n;
    const xm = x + (R - L) / n / 2;
    d += ` Q${xm.toFixed(1)} ${(hemAt(h, xm) + 18).toFixed(1)} ${x.toFixed(1)} ${(hemAt(h, x) + 13).toFixed(1)}`;
  }
  d += ' Z';
  const id = `${uid}-ruffle`;
  return (
    <g data-testid="hem-ruffle">
      <defs>
        <clipPath id={id}>
          <path d={d} />
        </clipPath>
      </defs>
      <path d={d} fill={fill} stroke={OUTLINE} strokeWidth={1.2} strokeLinejoin="round" />
      <g clipPath={`url(#${id})`}>
        {Array.from({ length: n * 2 }, (_, k) => {
          const x = L + ((k + 0.5) * (R - L)) / (n * 2);
          const top = hemAt(h, x) - 2;
          return (
            <path
              key={k}
              d={`M${x.toFixed(1)} ${top.toFixed(1)} L${(x + (x - 150) * 0.04).toFixed(1)} ${(top + 20).toFixed(1)}`}
              stroke={k % 2 ? '#fff' : DARK}
              strokeOpacity={k % 2 ? 0.25 : 0.16}
              strokeWidth={3}
              filter={`url(#${uid}-soft)`}
            />
          );
        })}
        <Surface uid={uid} />
      </g>
    </g>
  );
}

/** Scalloped lace trim along the hem, with eyelet holes. */
function Lace({ uid, h, colour }: { uid: string; h: Hem; colour: string }) {
  const n = Math.round((h.r - h.l) / 12);
  const step = (h.r - h.l) / n;
  const centres = Array.from({ length: n }, (_, k) => h.l + step * (k + 0.5));
  return (
    <g data-testid="hem-lace" filter={`url(#${uid}-lift)`} opacity={0.97}>
      <path d={hemLine(h, -1, 2)} stroke={colour} strokeWidth={10} fill="none" />
      {centres.map((cx) => (
        <circle key={cx} cx={cx} cy={hemAt(h, cx) + 6} r={7} fill={colour} stroke={OUTLINE} strokeWidth={0.8} />
      ))}
      <g fill={DARK} fillOpacity={0.22}>
        {centres.map((cx) => {
          const cy = hemAt(h, cx) + 7;
          return (
            <g key={cx}>
              <circle cx={cx} cy={cy} r={2} />
              <circle cx={cx - 3.4} cy={cy - 2.4} r={1} />
              <circle cx={cx + 3.4} cy={cy - 2.4} r={1} />
              <circle cx={cx + step / 2} cy={hemAt(h, cx + step / 2) - 2} r={1.3} />
            </g>
          );
        })}
      </g>
      <path d={hemLine(h, -5, 2)} {...stitchProps()} />
    </g>
  );
}

interface SkirtProps {
  uid: string;
  product: Product & { art: { kind: 'skirt' } };
  fill: string;
  design: DesignId;
  hem: HemId;
  waist: WaistId;
  printStyle: PrintStyleId;
}

function Skirt({ uid, product, fill, design, hem, waist, printStyle }: SkirtProps) {
  const { shape, accent } = product.art;
  const geo = SKIRT[shape];
  const h = geo.hem;
  const ink = inkFor(fill);
  const contrast = contrastFor(fill);
  const isPleated = shape === 'pleated' || shape === 'check';
  const isDenim = shape === 'denim-button' || shape === 'denim-slit';
  const isSlip = shape === 'slip' || shape === 'lace-slip';
  const laceColour = shape === 'lace-slip' ? accent : luminance(fill) > 0.85 ? '#efe4d3' : '#fbf8f2';
  const thread = isDenim ? accent : STITCH;

  return (
    <g>
      <defs>
        <clipPath id={`${uid}-body`}>
          <path d={geo.body} />
        </clipPath>
        {isPleated && (
          <>
            <linearGradient id={`${uid}-pleatA`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#fff" stopOpacity="0.22" />
              <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
              <stop offset="1" stopColor={DARK} stopOpacity="0.05" />
            </linearGradient>
            <linearGradient id={`${uid}-pleatB`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor={DARK} stopOpacity="0.17" />
              <stop offset="1" stopColor={DARK} stopOpacity="0.04" />
            </linearGradient>
          </>
        )}
        {isDenim && (
          <pattern id={`${uid}-twill`} width={3} height={3} patternUnits="userSpaceOnUse" patternTransform="rotate(-35)">
            <rect width={1.2} height={3} fill="#fff" fillOpacity={0.16} />
          </pattern>
        )}
        {isSlip && (
          <linearGradient id={`${uid}-sheen`} x1="0" y1="0" x2="1" y2="0.25">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.3" stopColor="#fff" stopOpacity="0.5" />
            <stop offset="0.4" stopColor="#fff" stopOpacity="0.05" />
            <stop offset="0.56" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.7" stopColor="#fff" stopOpacity="0.32" />
            <stop offset="0.8" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        )}
      </defs>

      {/* 1. shadow */}
      <g filter={`url(#${uid}-shadow)`} fill={fill}>
        <path d={geo.body} />
      </g>

      {/* the ruffle is sewn under the hem, so it is drawn first */}
      {hem === 'ruffle' && <Ruffle uid={uid} h={h} fill={fill} />}

      {/* 2. fabric colour and print */}
      <path data-testid="garment-body" d={geo.body} fill={fill} />
      <g clipPath={`url(#${uid}-body)`}>
        {shape === 'check' && <Plaid colour={isDark(fill) ? mix(fill, '#ffffff', 0.45) : accent} />}
        {isDenim && (
          <>
            <rect width={W} height={H} fill={`url(#${uid}-twill)`} />
            {/* worn-in wash fade down the front */}
            <ellipse cx={150} cy={160} rx={46} ry={92} fill="#fff" opacity={0.17} filter={`url(#${uid}-blur)`} />
          </>
        )}

        <g data-testid={`design-${design}`}>
          {design !== 'none' &&
            printPositions(printStyle, h, hem === 'band').map((p) => (
              <PlacedMotif key={`${p.cx}-${p.cy}`} id={design} ink={ink} cx={p.cx} cy={p.cy} s={p.s} />
            ))}
        </g>

        {hem === 'band' && (
          <g data-testid="hem-band">
            <path d={hemLine(h, -12, 12)} stroke={contrast} strokeWidth={28} fill="none" />
            <path d={hemLine(h, -23, 12)} {...stitchProps(isDark(contrast) ? 'rgba(255,255,255,0.45)' : STITCH)} />
          </g>
        )}

        {/* 3. shape and construction */}
        {isPleated && (
          <g>
            {Array.from({ length: 10 }, (_, i) => (
              <path
                key={i}
                d={`M${pleatTop(i)} 48 L${pleatTop(i + 1)} 48 L${pleatBottom(i + 1)} ${pleatHemY(i + 1)} L${pleatBottom(i)} ${pleatHemY(i)} Z`}
                fill={`url(#${uid}-${i % 2 ? 'pleatB' : 'pleatA'})`}
              />
            ))}
            {Array.from({ length: 9 }, (_, i) => (
              <g key={i}>
                <line x1={pleatTop(i + 1)} y1={48} x2={pleatBottom(i + 1)} y2={pleatHemY(i + 1)} stroke={DARK} strokeOpacity={0.18} />
                {/* pleats are stitched down over the hips */}
                <line x1={pleatTop(i + 1) + 2} y1={50} x2={pleatTop(i + 1) + 2 + (pleatBottom(i + 1) - pleatTop(i + 1)) * 0.1} y2={75} {...stitchProps()} />
              </g>
            ))}
          </g>
        )}

        {shape === 'denim-button' && (
          <g>
            <path d="M144 50 L144 300 M156 50 L156 300" {...stitchProps(thread)} />
            <path d="M110 52 Q118 92 140 56 M190 52 Q182 92 160 56" {...stitchProps(thread)} />
            <path d="M113 52 Q121 87 140 60 M187 52 Q179 87 160 60" {...stitchProps(thread)} />
            <g filter={`url(#${uid}-lift)`}>
              {[82, 126, 170, 214, 258].map((cy) => (
                <circle key={cy} cx={150} cy={cy} r={4.8} fill={`url(#${uid}-brass)`} />
              ))}
            </g>
          </g>
        )}

        {shape === 'denim-slit' && (
          <g>
            <path d="M110 52 Q118 90 140 54 M190 52 Q182 90 160 54" {...stitchProps(thread)} />
            <path d="M113 52 Q121 85 140 58 M187 52 Q179 85 160 58" {...stitchProps(thread)} />
            <path d="M172 292 L177 252 M188 292 L183 252" {...stitchProps(thread)} />
            <path d="M174 249 L186 249" stroke={thread} strokeWidth={2.4} />
          </g>
        )}

        {isSlip && (
          <g>
            <rect width={W} height={H} fill={`url(#${uid}-sheen)`} />
            {['M124 52 Q118 180 104 300', 'M150 52 Q153 180 146 306', 'M176 52 Q184 180 198 300'].map((d, i) => (
              <Fold key={d} uid={uid} d={d} strength={1.5} dx={i === 2 ? -6 : 6} width={7} />
            ))}
            {/* gathers under the elastic waist */}
            {Array.from({ length: 11 }, (_, k) => 110 + k * 8).map((x) => (
              <path key={x} d={`M${x} 48 Q${x + 2} 58 ${x + 1} 68`} stroke={DARK} strokeOpacity={0.1} strokeWidth={1.5} fill="none" />
            ))}
          </g>
        )}

        {!isPleated && (
          <>
            <path d={geo.body} fill={`url(#${uid}-sides)`} />
            <Fold uid={uid} d={`M${isSlip ? 128 : 118} 90 Q${isSlip ? 120 : 112} 200 ${h.l + 30} ${h.y}`} strength={0.8} />
          </>
        )}
        {!isPleated && hem !== 'band' && <path d={hemLine(h, -6)} {...stitchProps(thread)} />}

        {/* 4. light and texture */}
        <Surface uid={uid} grain={isDenim ? 0.55 : isSlip ? 0.18 : 0.35} />
      </g>
      <path d={geo.body} fill="none" stroke={OUTLINE} strokeWidth={1.4} strokeLinejoin="round" />

      {hem === 'lace' && <Lace uid={uid} h={h} colour={laceColour} />}

      <Waistband uid={uid} geo={geo} colour={waist === 'contrast' ? contrast : fill} elastic={isSlip} denim={isDenim} thread={thread} />
      {shape === 'denim-button' && waist !== 'belt' && waist !== 'bow' && (
        <circle cx={150} cy={(geo.waistY[0] + geo.waistY[1]) / 2} r={5.5} fill={`url(#${uid}-brass)`} filter={`url(#${uid}-lift)`} />
      )}
      {waist === 'belt' && <Belt uid={uid} geo={geo} fabric={fill} />}
      {waist === 'bow' && (
        <g data-testid="waist-bow" filter={`url(#${uid}-lift)`}>
          <PlacedMotif id="ribbon" ink={contrast} cx={150} cy={geo.waistY[1] - 2} s={0.32} />
        </g>
      )}
    </g>
  );
}

interface WaistbandProps {
  uid: string;
  geo: SkirtGeometry;
  colour: string;
  elastic: boolean;
  denim: boolean;
  thread: string;
}

function Waistband({ uid, geo, colour, elastic, denim, thread }: WaistbandProps) {
  const [x1, x2] = geo.waist;
  const [t, b] = geo.waistY;
  const band = `M${x1} ${t} Q150 ${t + 3} ${x2} ${t} L${x2} ${b} Q150 ${b + 3} ${x1} ${b} Z`;
  const id = `${uid}-band`;
  return (
    <g data-testid="waistband" data-colour={colour}>
      <defs>
        <clipPath id={id}>
          <path d={band} />
        </clipPath>
      </defs>
      {/* the inside of the back waistband, seen over the front edge */}
      <path d={`M${x1} ${t} Q150 ${t - 4} ${x2} ${t} Q150 ${t + 3} ${x1} ${t} Z`} fill={mix(colour, DARK, 0.35)} />
      <path d={band} fill={colour} filter={`url(#${uid}-lift)`} />
      <g clipPath={`url(#${id})`}>
        {elastic &&
          Array.from({ length: Math.round((x2 - x1) / 4) }, (_, k) => (
            <line key={k} x1={x1 + 2 + k * 4} y1={t} x2={x1 + 3 + k * 4} y2={b + 3} stroke={DARK} strokeOpacity={0.12} strokeWidth={1.4} />
          ))}
        <path d={`M${x1 + 3} ${t + 4} Q150 ${t + 7} ${x2 - 3} ${t + 4} M${x1 + 3} ${b - 3} Q150 ${b} ${x2 - 3} ${b - 3}`} {...stitchProps(thread)} />
        <Surface uid={uid} grain={denim ? 0.55 : 0.3} />
      </g>
      <path d={band} fill="none" stroke={OUTLINE} strokeWidth={1.2} />
      {denim &&
        [x1 + 12, x2 - 18].map((x) => (
          <g key={x}>
            <rect x={x} y={t - 2} width={6} height={b - t + 6} rx={1.5} fill={colour} stroke={OUTLINE} strokeWidth={0.8} />
            <line x1={x + 1} y1={t + 1} x2={x + 5} y2={t + 1} stroke={thread} strokeWidth={1.2} />
            <line x1={x + 1} y1={b + 1} x2={x + 5} y2={b + 1} stroke={thread} strokeWidth={1.2} />
          </g>
        ))}
    </g>
  );
}

function Belt({ uid, geo, fabric }: { uid: string; geo: SkirtGeometry; fabric: string }) {
  const [x1, x2] = geo.waist;
  const [t, b] = geo.waistY;
  const leather = isDark(fabric) ? '#b07a4f' : '#4b3326';
  const top = t + 3;
  const bottom = b - 3;
  return (
    <g data-testid="waist-belt" filter={`url(#${uid}-lift)`}>
      <path d={`M${x1 - 4} ${top} Q150 ${top + 3} ${x2 + 4} ${top} L${x2 + 4} ${bottom} Q150 ${bottom + 3} ${x1 - 4} ${bottom} Z`} fill={leather} />
      <path
        d={`M${x1 - 2} ${top + 2.5} Q150 ${top + 5.5} ${x2 + 2} ${top + 2.5} M${x1 - 2} ${bottom - 2.5} Q150 ${bottom + 0.5} ${x2 + 2} ${bottom - 2.5}`}
        {...stitchProps(mix(leather, '#ffffff', 0.4))}
      />
      {[160, 168, 176].map((x) => (
        <circle key={x} cx={x} cy={(top + bottom) / 2 + 1.5} r={1.3} fill={DARK} fillOpacity={0.6} />
      ))}
      <rect x={124} y={top - 3} width={22} height={bottom - top + 6} rx={3} fill="none" stroke={`url(#${uid}-brass)`} strokeWidth={3.5} />
      <line x1={126} y1={(top + bottom) / 2 + 1.5} x2={146} y2={(top + bottom) / 2 + 1.5} stroke={`url(#${uid}-brass)`} strokeWidth={2} />
    </g>
  );
}

// ---------------------------------------------------------------- Public component

interface GarmentArtProps {
  product: Product;
  /** Customization to show. Defaults to the product exactly as sold. */
  config?: CustomConfig;
  className?: string;
  /** Live preview: exposed to screen readers and tests. Otherwise decorative. */
  preview?: boolean;
}

export function GarmentArt({ product, config = defaultConfig(product), className, preview = false }: GarmentArtProps) {
  const uid = useSvgId('g');
  const fill = colourHex(product, config.colour);
  const asSold = defaultConfig(product);
  // Missing skirt options (e.g. carts saved before they existed) mean "as sold".
  const hem = config.hem ?? asSold.hem;
  const waist = config.waist ?? asSold.waist;
  const printStyle = config.printStyle ?? asSold.printStyle;

  const a11y = preview
    ? {
        role: 'img',
        'aria-label': `Preview: ${product.name}: ${describeCustom(product, { ...config, hem, waist, printStyle })}`,
        'data-testid': 'garment-preview',
        'data-colour': config.colour,
        'data-design': config.design,
        'data-sleeve': config.sleeve,
        'data-hem': hem,
        'data-waist': waist,
        'data-print-style': product.art.kind === 'skirt' ? printStyle : undefined,
      }
    : { 'aria-hidden': true, focusable: false };

  let garment: ReactNode;
  if (product.art.kind === 'tee') {
    garment = (
      <Tee
        uid={uid}
        product={product as TeeProps['product']}
        fill={fill}
        sleeve={config.sleeve ?? product.art.sleeve}
        design={config.design}
        text={normalizeText(config.text)}
      />
    );
  } else {
    garment = (
      <Skirt
        uid={uid}
        product={product as SkirtProps['product']}
        fill={fill}
        design={config.design}
        hem={hem ?? 'plain'}
        waist={waist ?? 'plain'}
        printStyle={printStyle ?? 'small'}
      />
    );
  }

  return (
    <svg viewBox={VIEWBOX} className={className} {...a11y}>
      <SharedDefs uid={uid} />
      {garment}
    </svg>
  );
}
