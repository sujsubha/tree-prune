import { useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import type { Branch, Cut, Point, TreeImage } from '../api'
import { APPROVED_COLOR, CATEGORIES } from '../categories'
import { CutMarker } from './Marker'

export type Selection = { kind: 'cut' | 'branch'; id: string } | null

interface Props {
  image: TreeImage
  branches: Branch[]
  cuts: Cut[]
  draftPath?: Point[]
  draftColor?: string
  selected?: Selection
  editable?: boolean
  cursor?: string
  onCanvasClick?: (p: Point) => void
  onCanvasDoubleClick?: () => void
  onSelect?: (s: Selection) => void
  onCutMoved?: (id: string, p: Point) => void
  onVertexMoved?: (branchId: string, index: number, p: Point) => void
}

type Drag = { kind: 'cut'; id: string } | { kind: 'vertex'; branchId: string; index: number }

/**
 * A photo with an SVG overlay. The SVG viewBox is the photo's natural pixel size, so
 * markers keep their shape at any zoom. All stored coordinates are normalised 0..1.
 */
export function PhotoCanvas(p: Props) {
  const svgRef = useRef<SVGSVGElement>(null)
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(
    p.image.widthPx && p.image.heightPx ? { w: p.image.widthPx, h: p.image.heightPx } : null,
  )
  const [drag, setDrag] = useState<Drag | null>(null)
  const [dragPos, setDragPos] = useState<Point | null>(null)
  const moved = useRef(false)

  const W = natural?.w ?? 1000
  const H = natural?.h ?? 750
  const size = Math.max(10, Math.max(W, H) * 0.016)

  function toPoint(e: { clientX: number; clientY: number }): Point {
    const r = svgRef.current!.getBoundingClientRect()
    const clamp = (v: number) => Math.min(1, Math.max(0, v))
    return { x: clamp((e.clientX - r.left) / r.width), y: clamp((e.clientY - r.top) / r.height) }
  }

  function startDrag(e: RPointerEvent, d: Drag, select: Selection) {
    e.stopPropagation()
    p.onSelect?.(select)
    if (!p.editable) return
    moved.current = false
    setDrag(d)
    setDragPos(null)
    svgRef.current?.setPointerCapture(e.pointerId)
  }

  function onMove(e: RPointerEvent) {
    if (!drag) return
    moved.current = true
    setDragPos(toPoint(e))
  }

  function onUp() {
    if (drag && moved.current && dragPos) {
      if (drag.kind === 'cut') p.onCutMoved?.(drag.id, dragPos)
      else p.onVertexMoved?.(drag.branchId, drag.index, dragPos)
    }
    setDrag(null)
    setDragPos(null)
    // the click event that follows a drag must not create a new point
    if (moved.current) setTimeout(() => { moved.current = false }, 0)
  }

  function onClick(e: React.MouseEvent) {
    if (moved.current) return
    p.onCanvasClick?.(toPoint(e))
  }

  const pathFor = (b: Branch) =>
    b.path.map((pt, i) => {
      const live = drag?.kind === 'vertex' && drag.branchId === b.id && drag.index === i && dragPos ? dragPos : pt
      return live
    })

  return (
    <div className="photo-canvas">
      <img
        src={p.image.contentUrl}
        alt={p.image.caption || p.image.originalName || 'Tree photo'}
        onLoad={(e) => setNatural({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
        draggable={false}
      />
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        style={{ cursor: p.cursor ?? 'default' }}
        onClick={onClick}
        onDoubleClick={() => p.onCanvasDoubleClick?.()}
        onPointerMove={onMove}
        onPointerUp={onUp}
        role="img"
        aria-label="Annotation layer"
      >
        {p.branches.map((b) => {
          const pts = pathFor(b)
          const sel = p.selected?.kind === 'branch' && p.selected.id === b.id
          const color = CATEGORIES[b.category].color
          const d = pts.map((pt) => `${pt.x * W},${pt.y * H}`).join(' ')
          const last = pts[pts.length - 1]
          return (
            <g key={b.id}>
              <polyline points={d} fill="none" stroke="#000" strokeOpacity={0.55} strokeWidth={size * 0.75} strokeLinecap="round" strokeLinejoin="round" />
              <polyline
                points={d} fill="none" stroke={color} strokeWidth={size * 0.4} strokeDasharray={b.source === 'AI' ? `${size} ${size * 0.6}` : undefined}
                strokeLinecap="round" strokeLinejoin="round" style={{ cursor: 'pointer' }}
                onPointerDown={(e) => { e.stopPropagation(); p.onSelect?.({ kind: 'branch', id: b.id }) }}
                onClick={(e) => e.stopPropagation()}
              />
              {sel && pts.map((pt, i) => (
                <circle key={i} cx={pt.x * W} cy={pt.y * H} r={size * 0.55} fill="#fff" stroke={color} strokeWidth={size * 0.2}
                  style={{ cursor: p.editable ? 'move' : 'pointer' }}
                  onPointerDown={(e) => startDrag(e, { kind: 'vertex', branchId: b.id, index: i }, { kind: 'branch', id: b.id })}
                  onClick={(e) => e.stopPropagation()} />
              ))}
              <text x={last.x * W + size * 0.8} y={last.y * H + size * 0.4} fontSize={size * 0.95} fontWeight={700}
                fill={sel ? '#ffeb3b' : '#fff'} stroke="#000" strokeWidth={size * 0.2} paintOrder="stroke" style={{ pointerEvents: 'none' }}>
                {b.label}
              </text>
            </g>
          )
        })}

        {p.draftPath && p.draftPath.length > 0 && (
          <g style={{ pointerEvents: 'none' }}>
            <polyline points={p.draftPath.map((pt) => `${pt.x * W},${pt.y * H}`).join(' ')} fill="none"
              stroke={p.draftColor ?? APPROVED_COLOR} strokeWidth={size * 0.4} strokeDasharray={`${size * 0.5} ${size * 0.4}`} />
            {p.draftPath.map((pt, i) => <circle key={i} cx={pt.x * W} cy={pt.y * H} r={size * 0.45} fill="#fff" />)}
          </g>
        )}

        {p.cuts.map((c) => {
          const live = drag?.kind === 'cut' && drag.id === c.id && dragPos ? dragPos : c
          const sel = p.selected?.kind === 'cut' && p.selected.id === c.id
          return (
            <g key={c.id} style={{ cursor: p.editable ? 'move' : 'pointer' }}
              onPointerDown={(e) => startDrag(e, { kind: 'cut', id: c.id }, { kind: 'cut', id: c.id })}
              onClick={(e) => e.stopPropagation()}>
              <CutMarker cut={c} x={live.x * W} y={live.y * H} size={size} selected={sel} />
            </g>
          )
        })}
      </svg>
    </div>
  )
}
