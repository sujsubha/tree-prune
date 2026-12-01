import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link as RouterLink, useParams } from 'react-router-dom'
import {
  Alert, Box, Button, Card, CardContent, Checkbox, Chip, Divider, FormControlLabel, FormGroup, Link, Stack, TextField,
  ToggleButton, ToggleButtonGroup, Typography,
} from '@mui/material'
import { SelectField } from '../components/Fields'
import {
  api, cutToInput, type Branch, type Category, type Cut, type CutInput, type PlanView, type Point,
  type ReviewStatus, type SafetyFlag, type Tree, type TreeImage,
} from '../api'
import {
  APPROVED_COLOR, CATEGORIES, CLEARANCE_REASONS, REJECTED_COLOR, SAFETY_FLAGS, STATUS_LABEL, VIEW_TYPES,
} from '../categories'
import { LegendSwatch } from '../components/Marker'
import { PhotoCanvas, type Selection } from '../components/PhotoCanvas'
import { HomeownerSafetyNotice, WarningList } from '../components/Warnings'
import { useSettings } from '../settings'

type Tool = 'select' | 'branch' | 'cut'

export default function Annotate() {
  const { treeId } = useParams() as { treeId: string }
  const { mode } = useSettings()
  const [tree, setTree] = useState<Tree | null>(null)
  const [images, setImages] = useState<TreeImage[]>([])
  const [imageId, setImageId] = useState<string | null>(null)
  const [branches, setBranches] = useState<Branch[]>([])
  const [pv, setPv] = useState<PlanView | null>(null)
  const [tool, setTool] = useState<Tool>('cut')
  const [category, setCategory] = useState<Category>('DEADWOOD')
  const [draft, setDraft] = useState<Point[]>([])
  const [selected, setSelected] = useState<Selection>(null)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)

  const fail = (e: unknown) => setError((e as Error).message)

  useEffect(() => {
    Promise.all([api.getTree(treeId), api.listImages(treeId, 'BEFORE'), api.listBranches(treeId), api.currentPlan(treeId)])
      .then(([t, imgs, brs, plan]) => {
        setTree(t); setImages(imgs); setBranches(brs); setPv(plan)
        setImageId((cur) => cur ?? imgs[0]?.id ?? null)
      })
      .catch(fail)
  }, [treeId])

  const refreshPlan = useCallback(async () => { if (pv) setPv(await api.getPlan(pv.plan.id)) }, [pv])

  const image = images.find((i) => i.id === imageId) ?? null
  const editable = pv?.plan.status === 'DRAFT'
  const imgBranches = useMemo(() => branches.filter((b) => b.imageId === imageId), [branches, imageId])
  const imgCuts = useMemo(() => (pv?.cuts ?? []).filter((c) => c.imageId === imageId), [pv, imageId])
  const selCut = selected?.kind === 'cut' ? pv?.cuts.find((c) => c.id === selected.id) ?? null : null
  const selBranch = selected?.kind === 'branch' ? branches.find((b) => b.id === selected.id) ?? null : null

  async function finishBranch() {
    if (!image || draft.length < 2) return
    try {
      const b = await api.createBranch(treeId, { imageId: image.id, category, path: draft })
      setBranches([...branches, b]); setDraft([]); setSelected({ kind: 'branch', id: b.id })
      setInfo(`Branch ${b.label} saved. Switch to “Mark cut point” and click on it to propose a cut.`)
    } catch (e) { fail(e) }
  }

  // Keyboard: Enter finishes a branch, Escape cancels drawing / clears selection.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input, textarea, select')) return
      if (e.key === 'Enter' && tool === 'branch') finishBranch()
      if (e.key === 'Escape') { setDraft([]); setSelected(null) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  async function onCanvasClick(p: Point) {
    setError(null); setInfo(null)
    if (!editable || !image || !pv) { setSelected(null); return }
    if (tool === 'branch') { setDraft([...draft, p]); return }
    if (tool === 'cut') {
      const linked = selBranch && selBranch.imageId === image.id ? selBranch : null
      try {
        const c = await api.createCut(pv.plan.id, {
          imageId: image.id, branchId: linked?.id ?? null, category: linked?.category ?? category, x: p.x, y: p.y,
        })
        await refreshPlan()
        setSelected({ kind: 'cut', id: c.id })
        setInfo(`Cut ${c.label} added${linked ? ` on branch ${linked.label}` : ''}. Add the reason on the right.`)
      } catch (e) { fail(e) }
      return
    }
    setSelected(null)
  }

  async function onCutMoved(id: string, p: Point) {
    const c = pv?.cuts.find((x) => x.id === id)
    if (!c) return
    try {
      const u = await api.updateCut(id, { ...cutToInput(c), x: p.x, y: p.y })
      await refreshPlan()
      if (c.reviewStatus === 'APPROVED' && u.reviewStatus === 'PROPOSED') setInfo(`${c.label} moved, so its approval was reset. It needs review again.`)
    } catch (e) { fail(e) }
  }

  async function onVertexMoved(branchId: string, index: number, p: Point) {
    const b = branches.find((x) => x.id === branchId)
    if (!b) return
    const path = b.path.map((pt, i) => (i === index ? p : pt))
    try {
      const u = await api.updateBranch(branchId, { imageId: b.imageId, category: b.category, path, notes: b.notes })
      setBranches(branches.map((x) => (x.id === u.id ? u : x)))
    } catch (e) { fail(e) }
  }

  if (error && !pv) return <Alert severity="error">{error}</Alert>
  if (!tree || !pv) return <Typography>Loading…</Typography>
  if (!images.length) return <Alert severity="info">No “before pruning” photos yet. <Link component={RouterLink} to={`/trees/${treeId}`}>Upload photos first.</Link></Alert>

  const cursor = !editable ? 'default' : tool === 'select' ? 'default' : 'crosshair'

  return (
    <Box>
      <Link component={RouterLink} to={`/trees/${treeId}`}>← {tree.tag}</Link>
      <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} sx={{ my: 1 }}>
        <Typography variant="h1">{mode === 'basic' ? 'Mark branches of concern' : 'Annotate & plan cuts'}</Typography>
        <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap">
          <Chip size="small" color={pv.plan.status === 'APPROVED' ? 'success' : pv.plan.status === 'DRAFT' ? 'warning' : 'default'}
            label={`Plan v${pv.plan.version} · ${pv.plan.status}`} />
          <Typography variant="body2" color="text.secondary">{pv.summary.totalCuts} cuts · {pv.summary.approved} approved · {pv.summary.proposed} awaiting review</Typography>
          <Button variant="outlined" component={RouterLink} to={`/trees/${treeId}/plan`}>Review whole plan →</Button>
        </Stack>
      </Stack>
      {mode === 'basic' && <HomeownerSafetyNotice />}
      {!editable && (
        <Alert severity="info" sx={{ mb: 2 }} action={
          <Button color="inherit" size="small" onClick={async () => { try { setPv(await api.newPlanVersion(treeId)); setSelected(null) } catch (e) { fail(e) } }}>
            Start a new plan version
          </Button>}>
          This plan is {pv.plan.status.toLowerCase()} and kept unchanged as an audit record.
        </Alert>
      )}

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) 400px' }, alignItems: 'start' }}>
        <Box>
          <Stack direction="row" gap={1} flexWrap="wrap" alignItems="center" sx={{ mb: 1 }}>
            <ToggleButtonGroup size="small" exclusive color="primary" value={tool} onChange={(_, t: Tool | null) => t && setTool(t)} aria-label="Annotation tools" disabled={!editable}>
              <ToggleButton value="select" title="Click a mark to edit it; drag to move it.">Select / move</ToggleButton>
              <ToggleButton value="branch" title="Click along the branch, then press Enter or Finish.">Draw branch</ToggleButton>
              <ToggleButton value="cut" title="Click where the proposed cut is. If a branch is selected, the cut is linked to it.">Mark cut point</ToggleButton>
            </ToggleButtonGroup>
            {tool === 'branch' && draft.length > 0 && <>
              <Button variant="contained" onClick={finishBranch} disabled={draft.length < 2}>Finish branch ({draft.length} pts)</Button>
              <Button onClick={() => setDraft([])}>Cancel</Button>
            </>}
          </Stack>
          <Stack direction="row" gap={0.75} flexWrap="wrap" alignItems="center" sx={{ mb: 1 }} aria-label="New marks use this category">
            <Typography variant="body2" color="text.secondary">New marks:</Typography>
            {(Object.keys(CATEGORIES) as Category[]).map((k) => (
              <Chip key={k} component="button" clickable onClick={() => setCategory(k)} aria-pressed={category === k}
                variant={category === k ? 'filled' : 'outlined'} sx={{ fontWeight: category === k ? 700 : 400 }}
                icon={<LegendSwatch shape={CATEGORIES[k].shape} color={CATEGORIES[k].color} glyph={CATEGORIES[k].short} />}
                label={CATEGORIES[k].label} />
            ))}
            <Chip variant="outlined" sx={{ borderStyle: 'dashed' }} icon={<LegendSwatch shape="circle" color={APPROVED_COLOR} glyph="✓" />} label="Approved" />
            <Chip variant="outlined" sx={{ borderStyle: 'dashed' }} icon={<LegendSwatch shape="circle" color={REJECTED_COLOR} glyph="✕" />} label="Rejected" />
          </Stack>
          {info && <Alert severity="info" sx={{ mb: 1 }} onClose={() => setInfo(null)}>{info}</Alert>}
          {error && <Alert severity="error" sx={{ mb: 1 }} onClose={() => setError(null)}>{error}</Alert>}
          {image && (
            <PhotoCanvas
              key={image.id}
              image={image}
              branches={imgBranches}
              cuts={imgCuts}
              draftPath={tool === 'branch' ? draft : undefined}
              draftColor={CATEGORIES[category].color}
              selected={selected}
              editable={editable}
              cursor={cursor}
              onCanvasClick={onCanvasClick}
              onCanvasDoubleClick={() => tool === 'branch' && finishBranch()}
              onSelect={(s) => { setSelected(s); setInfo(null) }}
              onCutMoved={onCutMoved}
              onVertexMoved={onVertexMoved}
            />
          )}
          <Stack direction="row" gap={1} sx={{ overflowX: 'auto', py: 1 }} aria-label="Photos">
            {images.map((img) => {
              const n = pv.cuts.filter((c) => c.imageId === img.id).length
              return (
                <Button key={img.id} variant={img.id === imageId ? 'contained' : 'outlined'} color="primary"
                  onClick={() => { setImageId(img.id); setDraft([]); setSelected(null) }}
                  sx={{ flexDirection: 'column', minWidth: 120, p: 0.5 }} className="strip-item">
                  <img src={img.contentUrl} alt="" />
                  <Typography variant="caption">{VIEW_TYPES[img.viewType]}{n ? ` · ${n} cut${n > 1 ? 's' : ''}` : ''}</Typography>
                </Button>
              )
            })}
          </Stack>
        </Box>

        <Stack gap={1.5}>
          {selCut && (
            <CutEditor key={selCut.id + selCut.reviewStatus + selCut.x + selCut.y} cut={selCut} branches={branches} editable={editable}
              onSaved={async () => { await refreshPlan() }}
              onDeleted={async () => { setSelected(null); await refreshPlan() }}
              onError={fail} />
          )}
          {selBranch && (
            <BranchEditor key={selBranch.id} branch={selBranch} editable={editable}
              cuts={pv.cuts.filter((c) => c.branchId === selBranch.id)}
              onSaved={(b) => setBranches(branches.map((x) => (x.id === b.id ? b : x)))}
              onDeleted={async () => { setBranches(branches.filter((x) => x.id !== selBranch.id)); setSelected(null); await refreshPlan() }}
              onError={fail} />
          )}
          {!selCut && !selBranch && (
            <Card><CardContent>
              <Typography variant="h2" gutterBottom>How this works</Typography>
              <Typography variant="body2" component="ol" sx={{ pl: 2, m: 0 }}>
                <li>Pick a category above (colour, shape and letter all show the category).</li>
                <li>Optionally <b>Draw branch</b> to outline the branch of concern.</li>
                <li><b>Mark cut point</b> and click where the cut would be.</li>
                <li>Select a mark to add the reason, safety flags and notes.</li>
                {mode === 'pro' ? <li>Approve or reject each cut, then approve the plan on the review page.</li>
                  : <li>Share the plan with an arborist. Only a professional approves cuts.</li>}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                Every mark starts as <b>Proposed</b>. Nothing is approved automatically, including future AI suggestions.
              </Typography>
            </CardContent></Card>
          )}

          <Card><CardContent>
            <Typography variant="h2" gutterBottom>On this photo</Typography>
            {!imgCuts.length && !imgBranches.length && <Typography variant="body2" color="text.secondary">No marks yet.</Typography>}
            <Stack component="ul" gap={0.5} sx={{ listStyle: 'none', p: 0, m: 0 }} className="mark-list">
              {imgCuts.map((c) => (
                <li key={c.id}>
                  <Button size="small" color="inherit" onClick={() => setSelected({ kind: 'cut', id: c.id })}
                    sx={{ justifyContent: 'flex-start', textAlign: 'left', fontWeight: selected?.id === c.id ? 700 : 400 }}
                    startIcon={<LegendSwatch shape={CATEGORIES[c.category].shape}
                      color={c.reviewStatus === 'APPROVED' ? APPROVED_COLOR : c.reviewStatus === 'REJECTED' ? REJECTED_COLOR : CATEGORIES[c.category].color}
                      glyph={c.reviewStatus === 'APPROVED' ? '✓' : c.reviewStatus === 'REJECTED' ? '✕' : CATEGORIES[c.category].short} />}>
                    {c.label} · {CATEGORIES[c.category].label} · {STATUS_LABEL[c.reviewStatus]}{c.requiresProfessional ? ' · ⚠ professional' : ''}
                  </Button>
                </li>
              ))}
              {imgBranches.map((b) => (
                <li key={b.id}>
                  <Button size="small" color="inherit" onClick={() => setSelected({ kind: 'branch', id: b.id })}
                    sx={{ justifyContent: 'flex-start', fontWeight: selected?.id === b.id ? 700 : 400 }}
                    startIcon={<span className="branch-chip" style={{ background: CATEGORIES[b.category].color }} />}>
                    {b.label} · branch · {CATEGORIES[b.category].label}
                  </Button>
                </li>
              ))}
            </Stack>
          </CardContent></Card>
          <WarningList warnings={pv.warnings.filter((w) => w.severity !== 'INFO')} />
        </Stack>
      </Box>
    </Box>
  )
}

const REVIEW_CHIP = { PROPOSED: 'warning', APPROVED: 'success', REJECTED: 'default' } as const
const CATEGORY_OPTIONS = Object.fromEntries(Object.entries(CATEGORIES).map(([k, v]) => [k, v.label]))

function CutEditor({ cut, branches, editable, onSaved, onDeleted, onError }: {
  cut: Cut; branches: Branch[]; editable: boolean; onSaved: () => Promise<void>; onDeleted: () => Promise<void>; onError: (e: unknown) => void
}) {
  const { mode, userName } = useSettings()
  const [f, setF] = useState<CutInput>(cutToInput(cut))
  const [dirty, setDirty] = useState(false)
  const [note, setNote] = useState(cut.reviewNote ?? '')
  const set = <K extends keyof CutInput>(k: K, v: CutInput[K]) => { setF({ ...f, [k]: v }); setDirty(true) }
  const toggleFlag = (fl: SafetyFlag) => {
    const cur = f.safetyFlags ?? []
    set('safetyFlags', cur.includes(fl) ? cur.filter((x) => x !== fl) : [...cur, fl])
  }
  const info = CATEGORIES[f.category]
  const branchOptions = {
    '': '(not linked)',
    ...Object.fromEntries(branches.filter((b) => b.imageId === cut.imageId).map((b) => [b.id, `${b.label} · ${CATEGORIES[b.category].label}`])),
  }

  async function save() {
    try { await api.updateCut(cut.id, f); setDirty(false); await onSaved() } catch (e) { onError(e) }
  }
  async function review(d: ReviewStatus) {
    try { await api.reviewCut(cut.id, d, note || undefined); await onSaved() } catch (e) { onError(e) }
  }
  async function del() {
    try { await api.deleteCut(cut.id); await onDeleted() } catch (e) { onError(e) }
  }

  return (
    <Card><CardContent>
      <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 1.5 }}>
        <Typography variant="h2" component="h2" sx={{ m: 0 }}>Cut {cut.label}</Typography>
        <Chip size="small" color={REVIEW_CHIP[cut.reviewStatus]} label={STATUS_LABEL[cut.reviewStatus]} />
      </Stack>
      {cut.source === 'AI' && (
        <Alert severity="info" sx={{ mb: 1.5 }}>AI suggestion{cut.aiConfidence != null ? ` (model confidence ${Math.round(cut.aiConfidence * 100)}%)` : ''}. A suggestion only, not an assessment.</Alert>
      )}
      <Stack gap={1.5} component="fieldset" disabled={!editable} sx={{ border: 0, p: 0, m: 0 }}>
        <SelectField label="Category" value={f.category} onChange={(e) => set('category', e.target.value as Category)} options={CATEGORY_OPTIONS} disabled={!editable}
          helperText={mode === 'basic' ? info.basicHelp : info.proHelp} />
        <SelectField label="Branch" value={f.branchId ?? ''} onChange={(e) => set('branchId', e.target.value || null)} options={branchOptions} disabled={!editable} />
        <TextField label={mode === 'basic' ? 'Why are you concerned?' : 'Reason for pruning'} multiline minRows={2} disabled={!editable}
          value={f.reason ?? ''} onChange={(e) => set('reason', e.target.value)}
          placeholder={mode === 'basic' ? 'e.g. no leaves on this branch since spring' : 'Objective and observed condition'} />
        {f.category === 'LOW_CLEARANCE' && (
          <Stack direction="row" gap={1}>
            <SelectField label="Clearance needed for" value={f.clearanceReason ?? ''} disabled={!editable}
              onChange={(e) => set('clearanceReason', e.target.value || null)} options={{ '': 'Choose…', ...CLEARANCE_REASONS }} />
            <TextField label="Desired clearance (ft)" type="number" disabled={!editable} slotProps={{ htmlInput: { min: 0, max: 100, step: 0.5 } }}
              value={f.desiredClearanceFt ?? ''} onChange={(e) => set('desiredClearanceFt', e.target.value === '' ? null : Number(e.target.value))} />
          </Stack>
        )}
        <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 1, p: 1.25, bgcolor: '#fbfbf8' }}>
          <Typography variant="body2"><b>Safety: does any of this apply?</b> Any tick means professional work only.</Typography>
          <FormGroup>
            {(Object.keys(SAFETY_FLAGS) as SafetyFlag[]).map((fl) => (
              <FormControlLabel key={fl} disabled={!editable} sx={{ alignItems: 'flex-start', mt: 0.5 }}
                control={<Checkbox size="small" sx={{ pt: 0.25 }} checked={(f.safetyFlags ?? []).includes(fl)} onChange={() => toggleFlag(fl)} />}
                label={<Typography variant="body2">{SAFETY_FLAGS[fl].label} <Typography component="span" variant="caption" color="text.secondary">— {SAFETY_FLAGS[fl].help}</Typography></Typography>} />
            ))}
          </FormGroup>
        </Box>
        <TextField label="Notes" multiline minRows={2} disabled={!editable} value={f.notes ?? ''} onChange={(e) => set('notes', e.target.value)} />
        <Stack direction="row" alignItems="center" gap={1}>
          <Button variant="contained" onClick={save} disabled={!dirty || !editable}>Save</Button>
          {cut.reviewStatus === 'APPROVED' && dirty && <Typography variant="caption" color="warning.main">Saving sends this cut back for review.</Typography>}
          <Box sx={{ flex: 1 }} />
          <Button color="error" onClick={del} disabled={!editable}>Delete cut</Button>
        </Stack>
      </Stack>
      {cut.requiresProfessional && <Alert severity="warning" sx={{ mt: 1.5 }}>⚠ Flagged for professional work. {mode === 'basic' && 'Do not attempt this cut yourself.'}</Alert>}

      <Divider sx={{ my: 2 }} />
      {mode === 'pro' ? (
        <Box>
          <Typography variant="h3" gutterBottom>Professional review</Typography>
          {cut.reviewedBy && <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>{STATUS_LABEL[cut.reviewStatus]} by {cut.reviewedBy} on {new Date(cut.reviewedAt!).toLocaleString()}</Typography>}
          <TextField label="Review note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. confirmed dead on site" disabled={!editable} sx={{ mb: 1 }} />
          {!userName && <Typography variant="caption" color="warning.main" display="block">Enter your name at the top right to review cuts.</Typography>}
          <Stack direction="row" gap={1} flexWrap="wrap">
            <Button variant="contained" color="success" onClick={() => review('APPROVED')} disabled={dirty || !userName || !editable}>✓ Approve cut</Button>
            <Button variant="outlined" onClick={() => review('REJECTED')} disabled={dirty || !userName || !editable}>✕ Reject</Button>
            {cut.reviewStatus !== 'PROPOSED' && <Button onClick={() => review('PROPOSED')} disabled={!editable}>Reset to proposed</Button>}
          </Stack>
          {dirty && <Typography variant="caption" color="text.secondary">Save your edits before reviewing.</Typography>}
        </Box>
      ) : (
        <Typography variant="body2" color="text.secondary">Status: {STATUS_LABEL[cut.reviewStatus]}. Cuts are approved by a professional in Professional mode.</Typography>
      )}
    </CardContent></Card>
  )
}

function BranchEditor({ branch, cuts, editable, onSaved, onDeleted, onError }: {
  branch: Branch; cuts: Cut[]; editable: boolean; onSaved: (b: Branch) => void; onDeleted: () => Promise<void>; onError: (e: unknown) => void
}) {
  const [category, setCategory] = useState<Category>(branch.category)
  const [notes, setNotes] = useState(branch.notes ?? '')
  async function save() {
    try { onSaved(await api.updateBranch(branch.id, { imageId: branch.imageId, category, path: branch.path, notes })) } catch (e) { onError(e) }
  }
  async function del() {
    try { await api.deleteBranch(branch.id); await onDeleted() } catch (e) { onError(e) }
  }
  return (
    <Card><CardContent>
      <Typography variant="h2" gutterBottom>Branch {branch.label}</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        Drag the white handles on the photo to adjust the path. With this branch selected, “Mark cut point” links new cuts to it.
      </Typography>
      <Stack gap={1.5}>
        <SelectField label="Category" value={category} onChange={(e) => setCategory(e.target.value as Category)} options={CATEGORY_OPTIONS} disabled={!editable} />
        <TextField label="Notes" multiline minRows={2} value={notes} onChange={(e) => setNotes(e.target.value)} disabled={!editable}
          placeholder="Condition, approximate diameter, what it crosses…" />
        <Typography variant="body2">Linked cuts: {cuts.length ? cuts.map((c) => c.label).join(', ') : 'none'}</Typography>
        <Stack direction="row">
          <Button variant="contained" onClick={save} disabled={!editable}>Save</Button>
          <Box sx={{ flex: 1 }} />
          <Button color="error" onClick={del} disabled={!editable}>Delete branch</Button>
        </Stack>
      </Stack>
    </CardContent></Card>
  )
}
