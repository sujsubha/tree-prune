import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, type AuditEvent, type Branch, type Plan, type PlanView, type Tree, type TreeImage } from '../api'
import { CATEGORIES, CLEARANCE_REASONS, SAFETY_FLAGS, STATUS_LABEL, VIEW_TYPES } from '../categories'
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

  if (!tree || !pv) return <div className="page">{error ? <p className="error">{error}</p> : 'Loading…'}</div>

  const imgName = (id: string) => { const i = images.find((x) => x.id === id); return i ? VIEW_TYPES[i.viewType] + ` #${images.indexOf(i) + 1}` : 'photo' }
  const brLabel = (id?: string) => branches.find((b) => b.id === id)?.label ?? '—'
  const withCuts = images.filter((img) => pv.cuts.some((c) => c.imageId === img.id))
  const canApprove = pv.plan.status === 'DRAFT' && pv.summary.approved > 0 && pv.summary.proposed === 0 && !!userName

  return (
    <div className="page wide">
      <p className="no-print"><Link to={`/trees/${treeId}`}>← {tree.tag}</Link></p>
      <div className="title-row">
        <h1>Pruning plan · {tree.tag}</h1>
        <div className="actions no-print">
          <select value={pv.plan.id} onChange={async (e) => setPv(await api.getPlan(e.target.value))} aria-label="Plan version">
            {plans.map((p) => <option key={p.id} value={p.id}>v{p.version} · {p.status}</option>)}
          </select>
          <Link className="button" to={`/trees/${treeId}/annotate`}>Edit marks</Link>
          <button onClick={() => window.print()}>Print / save PDF</button>
        </div>
      </div>
      <p>
        <span className={`pill status-${pv.plan.status.toLowerCase()}`}>Plan v{pv.plan.version} · {pv.plan.status}</span>{' '}
        {pv.plan.approvedBy && <span className="small">Approved by <b>{pv.plan.approvedBy}</b> on {new Date(pv.plan.approvedAt!).toLocaleString()}</span>}
      </p>
      <p className="small muted">
        Live Oak · {tree.locationText || 'no location'} · condition {tree.condition.toLowerCase()} · {tree.inspector ? `assessed by ${tree.inspector}` : ''}
        {tree.assessedAt ? ` on ${new Date(tree.assessedAt).toLocaleDateString()}` : ''}
      </p>
      {mode === 'basic' && <HomeownerSafetyNotice />}
      {error && <p className="error">{error}</p>}

      <div className="summary-row">
        <Stat n={pv.summary.totalCuts} label="proposed cuts" />
        <Stat n={pv.summary.approved} label="approved" />
        <Stat n={pv.summary.rejected} label="rejected" />
        <Stat n={pv.summary.proposed} label="awaiting review" />
        <Stat n={pv.summary.requiresProfessional} label="professional only" />
      </div>

      <WarningList warnings={pv.warnings} />

      {withCuts.length === 0 && <p className="muted">No cuts have been marked yet. <Link to={`/trees/${treeId}/annotate`}>Start marking.</Link></p>}
      <div className="plan-photos">
        {withCuts.map((img) => (
          <figure key={img.id} className="card">
            <PhotoCanvas image={img} branches={branches.filter((b) => b.imageId === img.id)} cuts={pv.cuts.filter((c) => c.imageId === img.id)} />
            <figcaption className="small">{imgName(img.id)}</figcaption>
          </figure>
        ))}
      </div>

      {pv.cuts.length > 0 && (
        <table className="table">
          <thead><tr><th>Cut</th><th>Category</th><th>Photo</th><th>Branch</th><th>Reason</th><th>Safety</th><th>Status</th></tr></thead>
          <tbody>
            {pv.cuts.map((c) => (
              <tr key={c.id} className={c.reviewStatus === 'REJECTED' ? 'rejected-row' : ''}>
                <td><b>{c.label}</b>{c.source === 'AI' ? ' (AI suggestion)' : ''}</td>
                <td>{CATEGORIES[c.category].label}{c.category === 'LOW_CLEARANCE' && c.clearanceReason
                  ? <div className="small muted">{CLEARANCE_REASONS[c.clearanceReason]}{c.desiredClearanceFt ? `, ${c.desiredClearanceFt} ft` : ''}</div> : null}</td>
                <td>{imgName(c.imageId)}</td>
                <td>{brLabel(c.branchId)}</td>
                <td>{c.reason}{c.notes && <div className="small muted">{c.notes}</div>}</td>
                <td>{c.safetyFlags.length ? c.safetyFlags.map((f) => SAFETY_FLAGS[f].label).join(', ') : '—'}</td>
                <td>{STATUS_LABEL[c.reviewStatus]}{c.reviewedBy && <div className="small muted">{c.reviewedBy}{c.reviewNote ? `: ${c.reviewNote}` : ''}</div>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {pv.plan.status === 'DRAFT' && (
        mode === 'pro' ? (
          <section className="card no-print">
            <h2>Approve plan</h2>
            <p className="small muted">
              Approving freezes this version as the audit record. All cuts must be approved or rejected first.
              Approval means a qualified person has reviewed the plan; photo-based marks are not a substitute for an on-site assessment.
            </p>
            <label>Approval notes<textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
            {!userName && <p className="small warn-text">Enter your name at the top right to approve.</p>}
            {pv.summary.proposed > 0 && <p className="small warn-text">{pv.summary.proposed} cut(s) still need review.</p>}
            <button className="approve" disabled={!canApprove} onClick={approve}>Approve plan v{pv.plan.version}</button>
          </section>
        ) : (
          <section className="card no-print">
            <h2>Share with an arborist</h2>
            <p className="small">Use <b>Print / save PDF</b> to send this plan to a certified arborist. They can review and approve cuts in Professional mode.
              Sharing links and accounts are not built yet.</p>
          </section>
        )
      )}

      {mode === 'pro' && audit.length > 0 && (
        <section className="card">
          <h2>Audit trail (this version)</h2>
          <ul className="audit small">
            {audit.map((a) => (
              <li key={a.id}>{new Date(a.createdAt).toLocaleString()} · <b>{a.actor}</b> · {a.entityType.toLowerCase()} {String(a.detail?.label ?? '')} {a.action.toLowerCase()}
                {a.detail?.decision ? ` → ${String(a.detail.decision).toLowerCase()}` : ''}{a.detail?.approvalReset ? ' (approval reset)' : ''}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

function Stat({ n, label }: { n: number; label: string }) {
  return <div className="stat"><div className="stat-n">{n}</div><div className="small muted">{label}</div></div>
}
