import type { DesignId } from '../lib/customizer';

// Every motif is drawn around the point (150, 115) and fits roughly within ±48 × ±45.
// Callers move/scale it with a transform, so one drawing works on a tee chest or as a skirt print.

/** Four-point "Y2K" sparkle with curved sides. */
const sparkle = (cx: number, cy: number, r: number) =>
  `M${cx} ${cy - r} Q${cx} ${cy} ${cx + r} ${cy} Q${cx} ${cy} ${cx} ${cy + r} Q${cx} ${cy} ${cx - r} ${cy} Q${cx} ${cy} ${cx} ${cy - r}Z`;

export function Motif({ id, ink }: { id: DesignId; ink: string }) {
  switch (id) {
    case 'none':
      return null;

    case 'ribbon':
      return (
        <g fill={ink}>
          <path d="M150 112 C126 80 98 92 110 118 C117 133 138 126 150 112 Z" />
          <path d="M150 112 C174 80 202 92 190 118 C183 133 162 126 150 112 Z" />
          <path d="M145 118 L126 160 L137 155 L144 165 L150 122 Z" />
          <path d="M155 118 L174 160 L163 155 L156 165 L150 122 Z" />
          <ellipse cx={150} cy={114} rx={9} ry={10} />
        </g>
      );

    case 'checkerboard':
      return (
        <g fill={ink}>
          {Array.from({ length: 5 }, (_, r) =>
            Array.from({ length: 6 }, (_, c) =>
              (r + c) % 2 === 0 ? <rect key={`${r}-${c}`} x={105 + c * 15} y={78 + r * 15} width={15} height={15} /> : null,
            ),
          )}
        </g>
      );

    case 'cherries':
      return (
        <g>
          <path d="M127 132 Q137 98 160 78 M171 126 Q166 100 160 78" fill="none" stroke={ink} strokeWidth={4} strokeLinecap="round" />
          <path d="M160 78 Q182 66 194 82 Q174 92 160 78 Z" fill={ink} />
          <circle cx={125} cy={138} r={16} fill={ink} />
          <circle cx={172} cy={132} r={16} fill={ink} />
          <circle cx={119} cy={132} r={4} fill="#fff" opacity={0.55} />
          <circle cx={166} cy={126} r={4} fill="#fff" opacity={0.55} />
        </g>
      );

    case 'y2k-sparkles':
      return (
        <g fill={ink}>
          <path d={sparkle(148, 114, 34)} />
          <path d={sparkle(110, 84, 13)} />
          <path d={sparkle(190, 144, 15)} />
          <path d={sparkle(188, 82, 8)} />
          <circle cx={112} cy={148} r={4} />
          <circle cx={128} cy={70} r={3} />
        </g>
      );

    case 'varsity':
      return (
        <g fill={ink}>
          <path d={sparkle(150, 74, 9)} />
          <text
            x={150}
            y={144}
            textAnchor="middle"
            fontSize={54}
            fontWeight={900}
            fontFamily="system-ui, sans-serif"
            letterSpacing={-2}
          >
            07
          </text>
          <rect x={112} y={152} width={76} height={5} rx={2.5} />
          <rect x={124} y={161} width={52} height={3} rx={1.5} />
        </g>
      );

    case 'butterfly':
      return (
        <g fill={ink}>
          <path d="M150 112 C122 70 96 78 104 108 C108 122 132 122 150 112 Z" />
          <path d="M150 112 C178 70 204 78 196 108 C192 122 168 122 150 112 Z" />
          <path d="M150 116 C128 122 110 140 124 154 C136 162 148 140 150 116 Z" opacity={0.75} />
          <path d="M150 116 C172 122 190 140 176 154 C164 162 152 140 150 116 Z" opacity={0.75} />
          <ellipse cx={150} cy={118} rx={4} ry={22} />
          <path d="M148 98 Q140 82 131 77 M152 98 Q160 82 169 77" fill="none" stroke={ink} strokeWidth={2.5} strokeLinecap="round" />
        </g>
      );
  }
}

/** Places a motif with its centre at (cx, cy), scaled by s. */
export function PlacedMotif({ id, ink, cx, cy, s }: { id: DesignId; ink: string; cx: number; cy: number; s: number }) {
  return (
    <g transform={`translate(${cx} ${cy}) scale(${s}) translate(-150 -115)`}>
      <Motif id={id} ink={ink} />
    </g>
  );
}

/** Small thumbnail of a design, used on the option buttons. */
export function DesignSwatch({ id }: { id: DesignId }) {
  const ink = '#2a2540';
  return (
    <svg viewBox="98 66 104 100" aria-hidden="true" focusable="false" className="design-swatch">
      {id === 'none' ? (
        <g fill="none" stroke={ink} strokeWidth={5} opacity={0.45}>
          <circle cx={150} cy={115} r={28} />
          <line x1={130} y1={135} x2={170} y2={95} />
        </g>
      ) : (
        <Motif id={id} ink={ink} />
      )}
    </svg>
  );
}
