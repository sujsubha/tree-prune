import type { Warning } from '../api'

const ICON = { STOP: '⛔', CAUTION: '⚠️', INFO: 'ℹ️' } as const
const TITLE = { STOP: 'Stop', CAUTION: 'Caution', INFO: 'Note' } as const

export function WarningList({ warnings }: { warnings: Warning[] }) {
  if (!warnings.length) return null
  const order = { STOP: 0, CAUTION: 1, INFO: 2 }
  return (
    <ul className="warnings">
      {[...warnings].sort((a, b) => order[a.severity] - order[b.severity]).map((w) => (
        <li key={w.code} className={`warning ${w.severity.toLowerCase()}`}>
          <span aria-hidden="true">{ICON[w.severity]}</span>
          <div>
            <strong>{TITLE[w.severity]}: </strong>{w.message}
            <div className="muted small">Source: {w.source}</div>
          </div>
        </li>
      ))}
    </ul>
  )
}

/** Shown in Basic mode so homeowners know what they should not attempt. */
export function HomeownerSafetyNotice() {
  return (
    <div className="notice">
      <strong>Before you pick up a saw:</strong> this tool helps you document what you see and share it with an arborist.
      It does not tell you a branch is safe to cut. Leave anything near power lines, anything above head height,
      large limbs, and anything you are unsure about to a certified arborist.
    </div>
  )
}
