import type { Cut } from '../api'
import { APPROVED_COLOR, CATEGORIES, REJECTED_COLOR } from '../categories'

/** Shape + letter + colour for a cut point, so meaning never depends on colour alone. */
export function CutMarker({ cut, x, y, size, selected }: { cut: Cut; x: number; y: number; size: number; selected?: boolean }) {
  const info = CATEGORIES[cut.category]
  const approved = cut.reviewStatus === 'APPROVED'
  const rejected = cut.reviewStatus === 'REJECTED'
  const fill = approved ? APPROVED_COLOR : rejected ? REJECTED_COLOR : info.color
  const glyph = approved ? '✓' : rejected ? '✕' : info.short
  const s = size
  return (
    <g transform={`translate(${x} ${y})`} opacity={rejected ? 0.7 : 1}>
      {selected && <circle r={s * 1.7} fill="none" stroke="#ffeb3b" strokeWidth={s * 0.25} />}
      <Shape shape={info.shape} s={s} fill={fill} />
      <text textAnchor="middle" dominantBaseline="central" fontSize={s * 1.05} fontWeight={700} fill="#fff" style={{ pointerEvents: 'none' }}>
        {glyph}
      </text>
      <text x={s * 1.5} y={-s * 1.1} fontSize={s * 1.0} fontWeight={700} fill="#fff" stroke="#000" strokeWidth={s * 0.22} paintOrder="stroke" style={{ pointerEvents: 'none' }}>
        {cut.label}{cut.requiresProfessional ? ' ⚠' : ''}
      </text>
    </g>
  )
}

export function Shape({ shape, s, fill }: { shape: string; s: number; fill: string }) {
  const stroke = { stroke: '#fff', strokeWidth: s * 0.22 }
  switch (shape) {
    case 'diamond':
      return <polygon points={`0,${-s * 1.25} ${s * 1.25},0 0,${s * 1.25} ${-s * 1.25},0`} fill={fill} {...stroke} />
    case 'triangle':
      return <polygon points={`0,${-s * 1.3} ${s * 1.2},${s * 0.9} ${-s * 1.2},${s * 0.9}`} fill={fill} {...stroke} />
    case 'square':
      return <rect x={-s} y={-s} width={s * 2} height={s * 2} rx={s * 0.2} fill={fill} {...stroke} />
    default:
      return <circle r={s} fill={fill} {...stroke} />
  }
}

/** Small inline legend swatch (an SVG so it matches the canvas markers). */
export function LegendSwatch({ shape, color, glyph }: { shape: string; color: string; glyph: string }) {
  return (
    <svg width="22" height="22" viewBox="-14 -14 28 28" aria-hidden="true">
      <Shape shape={shape} s={10} fill={color} />
      <text textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={700} fill="#fff">{glyph}</text>
    </svg>
  )
}
