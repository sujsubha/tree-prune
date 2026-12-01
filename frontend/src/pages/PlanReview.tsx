import { useEffect, useState } from 'react'
import { Link as RouterLink, useParams } from 'react-router-dom'
import {
  Alert, Box, Button, Card, CardContent, Chip, Link, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography,
} from '@mui/material'
import { api, type AuditEvent, type Branch, type Plan, type PlanView, type Tree, type TreeImage } from '../api'
import { CATEGORIES, CLEARANCE_REASONS, SAFETY_FLAGS, STATUS_LABEL, VIEW_TYPES } from '../categories'
import { SelectField } from '../components/Fields'
import { PhotoCanvas } from '../components/PhotoCanvas'
import { HomeownerSafetyNotice, WarningList } from '../components/Warnings'
import { useSettings } from '../settings'

/** Stage 2 review: every proposed cut on the original photos, warnings, and plan approval. */
export default function PlanReview() {
  const { treeId } = useParams() as { treeId: string }
  const { mode, userName } = useSettings()
  const [tree, setTree] = useState<Tree | null>(null)
  const [images, setImages] = useState<TreeImage[]>([])
  const [branches, setBranches] = useState<Branch[]>([])
  const [plans, setPlans] = useState<Plan[]>([])
  const [pv, setPv] = useState<PlanView | null>(null)
  const [audit, setAudit] = useState<AuditEvent[]>([])
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([api.getTree(treeId), api.listImages(treeId, 'BEFORE'), api.listBranches(treeId), api.currentPlan(treeId), api.listPlans(treeId)])
      .then(([t, imgs, brs, plan, all]) => { setTree(t); setImages(imgs); setBranches(brs); setPv(plan); setPlans(all) })
      .catch((e) => setError(e.message))
  }, [treeId])

  useEffect(() => { if (pv) api.planAudit(pv.plan.id).then((a) => setAudit(a.events)).catch(() => setAudit([])) }, [pv])

  async function approve() {
    if (!pv) return
    setError(null)
    try { setPv(await api.approvePlan(pv.plan.id, notes || undefined)); setPlans(await api.listPlans(treeId)) } catch (e) { setError((e as Error).message) }
  }

  if (!tree || !pv) return <Box>{error ? <Alert severity="error">{error}</Alert> : 'Loading…'}</Box>

  const imgName = (id: string) => { const i = images.find((x) => x.id === id); return i ? VIEW_TYPES[i.viewType] + ` #${images.indexOf(i) + 1}` : 'photo' }
  const brLabel = (id?: string) => branches.find((b) => b.id === id)?.label ?? '—'
  const withCuts = images.filter((img) => pv.cuts.some((c) => c.imageId === img.id))
  const canApprove = pv.plan.status === 'DRAFT' && pv.summary.approved > 0 && pv.summary.proposed === 0 && !!userName
  const versionOptions = Object.fromEntries(plans.map((p) => [p.id, `v${p.version} · ${p.status}`]))

  return (
    <Box>
      <Link component={RouterLink} to={`/trees/${treeId}`} className="no-print">← {tree.tag}</Link>
      <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} sx={{ my: 1 }}>
        <Typography variant="h1">Pruning plan · {tree.tag}</Typography>
        <Stack direction="row" gap={1} alignItems="center" className="no-print">
          <SelectField label="Plan version" value={pv.plan.id} onChange={async (e) => setPv(await api.getPlan(e.target.value))} options={versionOptions} sx={{ width: 180 }} />
          <Button variant="outlined" component={RouterLink} to={`/trees/${treeId}/annotate`}>Edit marks</Button>
          <Button variant="outlined" onClick={() => window.print()}>Print / save PDF</Button>
        </Stack>
      </Stack>
      <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 0.5 }}>
        <Chip size="small" color={pv.plan.status === 'APPROVED' ? 'success' : pv.plan.status === 'DRAFT' ? 'warning' : 'default'} label={`Plan v${pv.plan.version} · ${pv.plan.status}`} />
        {pv.plan.approvedBy && <Typography variant="body2">Approved by <b>{pv.plan.approvedBy}</b> on {new Date(pv.plan.approvedAt!).toLocaleString()}</Typography>}
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Live Oak · {tree.locationText || 'no location'} · condition {tree.condition.toLowerCase()} {tree.inspector ? `· assessed by ${tree.inspector}` : ''}
        {tree.assessedAt ? ` on ${new Date(tree.assessedAt).toLocaleDateString()}` : ''}
      </Typography>
      {mode === 'basic' && <HomeownerSafetyNotice />}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Stack direction="row" gap={1.5} flexWrap="wrap" sx={{ mb: 2 }}>
        <Stat n={pv.summary.totalCuts} label="proposed cuts" />
        <Stat n={pv.summary.approved} label="approved" />
        <Stat n={pv.summary.rejected} label="rejected" />
        <Stat n={pv.summary.proposed} label="awaiting review" />
        <Stat n={pv.summary.requiresProfessional} label="professional only" />
      </Stack>

      <WarningList warnings={pv.warnings} />

      {withCuts.length === 0 && <Alert severity="info" sx={{ mb: 2 }}>No cuts have been marked yet. <Link component={RouterLink} to={`/trees/${treeId}/annotate`}>Start marking.</Link></Alert>}
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fill, minmax(420px, 1fr))', mb: 2 }}>
        {withCuts.map((img) => (
          <Card key={img.id} sx={{ p: 1 }}>
            <PhotoCanvas image={img} branches={branches.filter((b) => b.imageId === img.id)} cuts={pv.cuts.filter((c) => c.imageId === img.id)} />
            <Typography variant="caption">{imgName(img.id)}</Typography>
          </Card>
        ))}
      </Box>

      {pv.cuts.length > 0 && (
        <Card sx={{ mb: 2, overflowX: 'auto' }}>
          <Table size="small">
            <TableHead><TableRow><TableCell>Cut</TableCell><TableCell>Category</TableCell><TableCell>Photo</TableCell><TableCell>Branch</TableCell><TableCell>Reason</TableCell><TableCell>Safety</TableCell><TableCell>Status</TableCell></TableRow></TableHead>
            <TableBody>
              {pv.cuts.map((c) => (
                <TableRow key={c.id} className={c.reviewStatus === 'REJECTED' ? 'rejected-row' : ''}>
                  <TableCell><b>{c.label}</b>{c.source === 'AI' ? ' (AI suggestion)' : ''}</TableCell>
                  <TableCell>{CATEGORIES[c.category].label}{c.category === 'LOW_CLEARANCE' && c.clearanceReason
                    ? <Typography variant="caption" display="block" color="text.secondary">{CLEARANCE_REASONS[c.clearanceReason]}{c.desiredClearanceFt ? `, ${c.desiredClearanceFt} ft` : ''}</Typography> : null}</TableCell>
                  <TableCell>{imgName(c.imageId)}</TableCell>
                  <TableCell>{brLabel(c.branchId)}</TableCell>
                  <TableCell>{c.reason}{c.notes && <Typography variant="caption" display="block" color="text.secondary">{c.notes}</Typography>}</TableCell>
                  <TableCell>{c.safetyFlags.length ? c.safetyFlags.map((f) => SAFETY_FLAGS[f].label).join(', ') : '—'}</TableCell>
                  <TableCell>{STATUS_LABEL[c.reviewStatus]}{c.reviewedBy && <Typography variant="caption" display="block" color="text.secondary">{c.reviewedBy}{c.reviewNote ? `: ${c.reviewNote}` : ''}</Typography>}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {pv.plan.status === 'DRAFT' && (
        <Card sx={{ mb: 2 }} className="no-print"><CardContent>
          {mode === 'pro' ? <>
            <Typography variant="h2" gutterBottom>Approve plan</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
              Approving freezes this version as the audit record. All cuts must be approved or rejected first.
              Approval means a qualified person has reviewed the plan; photo-based marks are not a substitute for an on-site assessment.
            </Typography>
            <TextField label="Approval notes" multiline minRows={2} value={notes} onChange={(e) => setNotes(e.target.value)} sx={{ mb: 1 }} />
            {!userName && <Typography variant="caption" color="warning.main" display="block">Enter your name at the top right to approve.</Typography>}
            {pv.summary.proposed > 0 && <Typography variant="caption" color="warning.main" display="block">{pv.summary.proposed} cut(s) still need review.</Typography>}
            <Button variant="contained" color="success" disabled={!canApprove} onClick={approve} sx={{ mt: 1 }}>Approve plan v{pv.plan.version}</Button>
          </> : <>
            <Typography variant="h2" gutterBottom>Share with an arborist</Typography>
            <Typography variant="body2">Use <b>Print / save PDF</b> to send this plan to a certified arborist. They can review and approve cuts in Professional mode.
              Sharing links and accounts are not built yet.</Typography>
          </>}
        </CardContent></Card>
      )}

      {mode === 'pro' && audit.length > 0 && (
        <Card><CardContent>
          <Typography variant="h2" gutterBottom>Audit trail (this version)</Typography>
          <Typography variant="body2" component="ul" sx={{ pl: 2, m: 0 }}>
            {audit.map((a) => (
              <li key={a.id}>{new Date(a.createdAt).toLocaleString()} · <b>{a.actor}</b> · {a.entityType.toLowerCase()} {String(a.detail?.label ?? '')} {a.action.toLowerCase()}
                {a.detail?.decision ? ` → ${String(a.detail.decision).toLowerCase()}` : ''}{a.detail?.approvalReset ? ' (approval reset)' : ''}</li>
            ))}
          </Typography>
        </CardContent></Card>
      )}
    </Box>
  )
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <Card sx={{ px: 2, py: 1, minWidth: 120 }}>
      <Typography variant="h5" fontWeight={700}>{n}</Typography>
      <Typography variant="caption" color="text.secondary">{label}</Typography>
    </Card>
  )
}
