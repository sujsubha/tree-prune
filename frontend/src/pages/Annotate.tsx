import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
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

  if (error && !pv) return <div className="page"><p className="error">{error}</p></div>
  if (!tree || !pv) return <div className="page">Loading…</div>
  if (!images.length) return <div className="page"><p>No “before pruning” photos yet. <Link to={`/trees/${treeId}`}>Upload photos first.</Link></p></div>

  const cursor = !editable ? 'default' : tool === 'select' ? 'default' : 'crosshair'

  return (
    <div className="page wide">
      <p><Link to={`/trees/${treeId}`}>← {tree.tag}</Link></p>
      <div className="title-row">
        <h1>{mode === 'basic' ? 'Mark branches of concern' : 'Annotate & plan cuts'}</h1>
        <div className="actions">
          <span className={`pill status-${pv.plan.status.toLowerCase()}`}>Plan v{pv.plan.version} · {pv.plan.status}</span>
          <span className="small muted">{pv.summary.totalCuts} cuts · {pv.summary.approved} approved · {pv.summary.proposed} awaiting review</span>
          <Link className="button" to={`/trees/${treeId}/plan`}>Review whole plan →</Link>
        </div>
      </div>
      {mode === 'basic' && <HomeownerSafetyNotice />}
      {!editable && (
        <div className="notice">
          This plan is {pv.plan.status.toLowerCase()} and kept unchanged as an audit record.{' '}
          <button className="link" onClick={async () => { try { setPv(await api.newPlanVersion(treeId)); setSelected(null) } catch (e) { fail(e) } }}>
            Start a new plan version
          </button> to make changes.
        </div>
      )}

      <div className="annotate">
        <div className="canvas-col">
          <div className="toolbar" role="toolbar" aria-label="Annotation tools">
            <ToolButton current={tool} value="select" set={setTool} disabled={!editable} label="Select / move" hint="Click a mark to edit it; drag to move it." />
            <ToolButton current={tool} value="branch" set={setTool} disabled={!editable} label="Draw branch" hint="Click along the branch, then press Enter or Finish." />
            <ToolButton current={tool} value="cut" set={setTool} disabled={!editable} label="Mark cut point" hint="Click where the proposed cut is. If a branch is selected, the cut is linked to it." />
            {tool === 'branch' && draft.length > 0 && <>
              <button className="primary" onClick={finishBranch} disabled={draft.length < 2}>Finish branch ({draft.length} pts)</button>
              <button onClick={() => setDraft([])}>Cancel</button>
            </>}
          </div>
          <div className="legend" aria-label="New marks use this category">
            <span className="small muted">New marks:</span>
            {(Object.keys(CATEGORIES) as Category[]).map((k) => (
              <button key={k} className={`legend-item ${category === k ? 'on' : ''}`} onClick={() => setCategory(k)} aria-pressed={category === k}>
                <LegendSwatch shape={CATEGORIES[k].shape} color={CATEGORIES[k].color} glyph={CATEGORIES[k].short} /> {CATEGORIES[k].label}
              </button>
            ))}
            <span className="legend-item static"><LegendSwatch shape="circle" color={APPROVED_COLOR} glyph="✓" /> Approved</span>
            <span className="legend-item static"><LegendSwatch shape="circle" color={REJECTED_COLOR} glyph="✕" /> Rejected</span>
          </div>
          {info && <p className="info small">{info}</p>}
          {error && <p className="error small">{error}</p>}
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
          <div className="strip" aria-label="Photos">
            {images.map((img) => {
              const n = pv.cuts.filter((c) => c.imageId === img.id).length
              return (
                <button key={img.id} className={`strip-item ${img.id === imageId ? 'on' : ''}`} onClick={() => { setImageId(img.id); setDraft([]); setSelected(null) }}>
                  <img src={img.contentUrl} alt="" />
                  <span className="small">{VIEW_TYPES[img.viewType]}{n ? ` · ${n} cut${n > 1 ? 's' : ''}` : ''}</span>
                </button>
              )
            })}
          </div>
        </div>

        <aside className="side-col">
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
            <div className="card">
              <h2>How this works</h2>
              <ol className="small">
                <li>Pick a category above (colour, shape and letter all show the category).</li>
                <li>Optionally <b>Draw branch</b> to outline the branch of concern.</li>
                <li><b>Mark cut point</b> and click where the cut would be.</li>
                <li>Select a mark to add the reason, safety flags and notes.</li>
                {mode === 'pro' ? <li>Approve or reject each cut, then approve the plan on the review page.</li>
                  : <li>Share the plan with an arborist. Only a professional approves cuts.</li>}
              </ol>
              <p className="small muted">Every mark starts as <b>Proposed</b>. Nothing is approved automatically, including future AI suggestions.</p>
            </div>
          )}

          <div className="card">
            <h2>On this photo</h2>
            {!imgCuts.length && !imgBranches.length && <p className="muted small">No marks yet.</p>}
            <ul className="mark-list">
              {imgCuts.map((c) => (
                <li key={c.id}>
                  <button className={`link ${selected?.id === c.id ? 'bold' : ''}`} onClick={() => setSelected({ kind: 'cut', id: c.id })}>
                    <LegendSwatch shape={CATEGORIES[c.category].shape}
                      color={c.reviewStatus === 'APPROVED' ? APPROVED_COLOR : c.reviewStatus === 'REJECTED' ? REJECTED_COLOR : CATEGORIES[c.category].color}
                      glyph={c.reviewStatus === 'APPROVED' ? '✓' : c.reviewStatus === 'REJECTED' ? '✕' : CATEGORIES[c.category].short} />
                    {c.label} · {CATEGORIES[c.category].label} · {STATUS_LABEL[c.reviewStatus]}{c.requiresProfessional ? ' · ⚠ professional' : ''}
                  </button>
                </li>
              ))}
              {imgBranches.map((b) => (
                <li key={b.id}>
                  <button className={`link ${selected?.id === b.id ? 'bold' : ''}`} onClick={() => setSelected({ kind: 'branch', id: b.id })}>
                    <span className="branch-chip" style={{ background: CATEGORIES[b.category].color }} /> {b.label} · branch · {CATEGORIES[b.category].label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <WarningList warnings={pv.warnings.filter((w) => w.severity !== 'INFO')} />
        </aside>
      </div>
    </div>
  )
}

function ToolButton({ current, value, set, label, hint, disabled }: { current: Tool; value: Tool; set: (t: Tool) => void; label: string; hint: string; disabled?: boolean }) {
  return <button className={current === value ? 'on' : ''} aria-pressed={current === value} title={hint} disabled={disabled} onClick={() => set(value)}>{label}</button>
}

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
  const treeBranches = branches.filter((b) => b.imageId === cut.imageId)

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
    <div className="card">
      <h2>Cut {cut.label} <span className={`pill review-${cut.reviewStatus.toLowerCase()}`}>{STATUS_LABEL[cut.reviewStatus]}</span></h2>
      {cut.source === 'AI' && (
        <p className="small notice">AI suggestion{cut.aiConfidence != null ? ` (model confidence ${Math.round(cut.aiConfidence * 100)}%)` : ''}. A suggestion only, not an assessment.</p>
      )}
      <fieldset disabled={!editable}>
        <label>Category
          <select value={f.category} onChange={(e) => set('category', e.target.value as Category)}>
            {(Object.keys(CATEGORIES) as Category[]).map((k) => <option key={k} value={k}>{CATEGORIES[k].label}</option>)}
          </select>
        </label>
        <p className="small muted">{mode === 'basic' ? info.basicHelp : info.proHelp}</p>
        <label>Branch
          <select value={f.branchId ?? ''} onChange={(e) => set('branchId', e.target.value || null)}>
            <option value="">(not linked)</option>
            {treeBranches.map((b) => <option key={b.id} value={b.id}>{b.label} · {CATEGORIES[b.category].label}</option>)}
          </select>
        </label>
        <label>{mode === 'basic' ? 'Why are you concerned?' : 'Reason for pruning'}
          <textarea rows={3} value={f.reason ?? ''} onChange={(e) => set('reason', e.target.value)}
            placeholder={mode === 'basic' ? 'e.g. no leaves on this branch since spring' : 'Objective and observed condition'} />
        </label>
        {f.category === 'LOW_CLEARANCE' && (
          <div className="grid2">
            <label>Clearance needed for
              <select value={f.clearanceReason ?? ''} onChange={(e) => set('clearanceReason', e.target.value || null)}>
                <option value="">Choose…</option>
                {Object.entries(CLEARANCE_REASONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label>Desired clearance (ft)
              <input type="number" min={0} max={100} step={0.5} value={f.desiredClearanceFt ?? ''}
                onChange={(e) => set('desiredClearanceFt', e.target.value === '' ? null : Number(e.target.value))} />
            </label>
          </div>
        )}
        <div className="flags">
          <div className="small"><b>Safety: does any of this apply?</b> Any tick means professional work only.</div>
          {(Object.keys(SAFETY_FLAGS) as SafetyFlag[]).map((fl) => (
            <label key={fl} className="check" title={SAFETY_FLAGS[fl].help}>
              <input type="checkbox" checked={(f.safetyFlags ?? []).includes(fl)} onChange={() => toggleFlag(fl)} />
              <span>{SAFETY_FLAGS[fl].label} <span className="muted small">— {SAFETY_FLAGS[fl].help}</span></span>
            </label>
          ))}
        </div>
        <label>Notes<textarea rows={2} value={f.notes ?? ''} onChange={(e) => set('notes', e.target.value)} /></label>
        <div className="actions">
          <button className="primary" onClick={save} disabled={!dirty}>Save</button>
          {cut.reviewStatus === 'APPROVED' && dirty && <span className="small warn-text">Saving sends this cut back for review.</span>}
          <div className="spacer" />
          <button className="link danger" onClick={del}>Delete cut</button>
        </div>
      </fieldset>
      {cut.requiresProfessional && <p className="small warn-text">⚠ Flagged for professional work. {mode === 'basic' && 'Do not attempt this cut yourself.'}</p>}

      {mode === 'pro' ? (
        <div className="review-box">
          <h3>Professional review</h3>
          {cut.reviewedBy && <p className="small muted">{STATUS_LABEL[cut.reviewStatus]} by {cut.reviewedBy} on {new Date(cut.reviewedAt!).toLocaleString()}</p>}
          <fieldset disabled={!editable}>
            <label>Review note<input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. confirmed dead on site" /></label>
            {!userName && <p className="small warn-text">Enter your name at the top right to review cuts.</p>}
            <div className="actions">
              <button className="approve" onClick={() => review('APPROVED')} disabled={dirty || !userName}>✓ Approve cut</button>
              <button onClick={() => review('REJECTED')} disabled={dirty || !userName}>✕ Reject</button>
              {cut.reviewStatus !== 'PROPOSED' && <button className="link" onClick={() => review('PROPOSED')}>Reset to proposed</button>}
            </div>
            {dirty && <p className="small muted">Save your edits before reviewing.</p>}
          </fieldset>
        </div>
      ) : (
        <p className="small muted">Status: {STATUS_LABEL[cut.reviewStatus]}. Cuts are approved by a professional in Professional mode.</p>
      )}
    </div>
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
    <div className="card">
      <h2>Branch {branch.label}</h2>
      <p className="small muted">Drag the white handles on the photo to adjust the path. With this branch selected, “Mark cut point” links new cuts to it.</p>
      <fieldset disabled={!editable}>
        <label>Category
          <select value={category} onChange={(e) => setCategory(e.target.value as Category)}>
            {(Object.keys(CATEGORIES) as Category[]).map((k) => <option key={k} value={k}>{CATEGORIES[k].label}</option>)}
          </select>
        </label>
        <label>Notes<textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Condition, approximate diameter, what it crosses…" /></label>
        <p className="small">Linked cuts: {cuts.length ? cuts.map((c) => c.label).join(', ') : 'none'}</p>
        <div className="actions">
          <button className="primary" onClick={save}>Save</button>
          <div className="spacer" />
          <button className="link danger" onClick={del}>Delete branch</button>
        </div>
      </fieldset>
    </div>
  )
}
