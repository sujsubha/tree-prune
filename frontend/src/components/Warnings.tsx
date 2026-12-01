import { Alert, AlertTitle, Stack, Typography } from '@mui/material'
import type { Warning } from '../api'

const SEVERITY = { STOP: 'error', CAUTION: 'warning', INFO: 'info' } as const
const TITLE = { STOP: 'Stop', CAUTION: 'Caution', INFO: 'Note' } as const
const ORDER = { STOP: 0, CAUTION: 1, INFO: 2 } as const

export function WarningList({ warnings }: { warnings: Warning[] }) {
  if (!warnings.length) return null
  return (
    <Stack spacing={1} sx={{ mb: 2 }} component="ul" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
      {[...warnings].sort((a, b) => ORDER[a.severity] - ORDER[b.severity]).map((w) => (
        <Alert key={w.code} severity={SEVERITY[w.severity]} variant="outlined" component="li">
          <AlertTitle sx={{ mb: 0 }}>{TITLE[w.severity]}</AlertTitle>
          {w.message}
          <Typography variant="caption" display="block" color="text.secondary">Source: {w.source}</Typography>
        </Alert>
      ))}
    </Stack>
  )
}

/** Shown in Basic mode so homeowners know what they should not attempt. */
export function HomeownerSafetyNotice() {
  return (
    <Alert severity="warning" sx={{ mb: 2 }}>
      <strong>Before you pick up a saw:</strong> this tool helps you document what you see and share it with an arborist.
      It does not tell you a branch is safe to cut. Leave anything near power lines, anything above head height,
      large limbs, and anything you are unsure about to a certified arborist.
    </Alert>
  )
}
