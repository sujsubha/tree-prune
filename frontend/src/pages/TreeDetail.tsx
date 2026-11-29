import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, type Condition, type Phase, type Tree, type TreeImage, type ViewType } from '../api'
import { VIEW_TYPES } from '../categories'
import { useSettings } from '../settings'

const PHASE_LABEL: Record<Phase, string> = { BEFORE: 'Before pruning', DURING: 'During work', AFTER: 'After pruning' }

export default function TreeDetail() {
  const { treeId } = useParams() as { treeId: string }
  const { mode } = useSettings()
  const nav = useNavigate()
  const [tree, setTree] = useState<Tree | null>(null)
  const [images, setImages] = useState<TreeImage[]>([])
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [phase, setPhase] = useState<Phase>('BEFORE')
  const [viewType, setViewType] = useState<ViewType>('FULL_TREE')

  useEffect(() => {
    api.getTree(treeId).then(setTree).catch((e) => setError(e.message))
    api.listImages(treeId).then(setImages).catch((e) => setError(e.message))
  }, [treeId])

  if (!tree) return <div className="page">{error ? <p className="error">{error}</p> : 'Loading…'}</div>

  const set = <K extends keyof Tree>(k: K, v: Tree[K]) => { setTree({ ...tree, [k]: v }); setSaved(false) }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    try { setTree(await api.updateTree(treeId, tree!)); setSaved(true) } catch (err) { setError((err as Error).message) }
  }

  async function upload(files: FileList | null) {
    if (!files || files.length === 0) return
    setUploading(true); setError(null)
    try {
      const added = await api.uploadImages(treeId, Array.from(files), phase, viewType)
      setImages([...images, ...added])
    } catch (err) { setError((err as Error).message) } finally { setUploading(false) }
  }

  async function changeView(img: TreeImage, vt: ViewType) {
    const u = await api.updateImage(img.id, { viewType: vt })
    setImages(images.map((i) => (i.id === u.id ? u : i)))
  }

  async function remove(img: TreeImage) {
    setError(null)
    try { await api.deleteImage(img.id); setImages(images.filter((i) => i.id !== img.id)) } catch (err) { setError((err as Error).message) }
  }

  async function removeTree() {
    if (!window.confirm(`Delete tree ${tree!.tag} and all its photos and plans? This cannot be undone.`)) return
    await api.deleteTree(treeId)
    nav('/')
  }

  const before = images.filter((i) => i.phase === 'BEFORE')

  return (
    <div className="page">
      <p><Link to="/">← Trees</Link></p>
      <div className="title-row">
        <h1>{tree.tag}</h1>
        <div className="actions">
          <Link className={`button primary ${before.length ? '' : 'disabled'}`} to={before.length ? `/trees/${treeId}/annotate` : '#'}>
            {mode === 'basic' ? 'Mark branches of concern' : 'Annotate & plan cuts'}
          </Link>
          <Link className="button" to={`/trees/${treeId}/plan`}>Review plan</Link>
        </div>
      </div>
      {!before.length && <p className="muted">Upload at least one “before pruning” photo to start marking.</p>}
      {error && <p className="error">{error}</p>}

      <section className="card">
        <h2>Photos</h2>
        <p className="muted small">
          {mode === 'basic'
            ? 'Take several photos: the whole tree from two or three sides, the trunk, the lower branches, and close-ups of anything that worries you. One photo is never enough to judge a tree.'
            : 'Recommended set: full tree (2–4 aspects), trunk/root flare, scaffold unions, lower canopy, and detail shots of each candidate branch.'}
        </p>
        <div className="row-form">
          <label>Stage
            <select value={phase} onChange={(e) => setPhase(e.target.value as Phase)}>
              {Object.entries(PHASE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>View
            <select value={viewType} onChange={(e) => setViewType(e.target.value as ViewType)}>
              {Object.entries(VIEW_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label className="button primary file-button">
            {uploading ? 'Uploading…' : 'Add photos'}
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={uploading}
              onChange={(e) => { upload(e.target.files); e.target.value = '' }} />
          </label>
          <span className="muted small">JPEG, PNG or WebP, up to 25 MB each. You can select several at once.</span>
        </div>

        {(['BEFORE', 'DURING', 'AFTER'] as Phase[]).map((ph) => {
          const list = images.filter((i) => i.phase === ph)
          if (!list.length) return null
          return (
            <div key={ph}>
              <h3>{PHASE_LABEL[ph]} <span className="muted">({list.length})</span></h3>
              <div className="gallery">
                {list.map((img) => (
                  <figure key={img.id} className="thumb">
                    <a href={img.contentUrl} target="_blank" rel="noreferrer"><img src={img.contentUrl} alt={img.originalName ?? ''} loading="lazy" /></a>
                    <figcaption>
                      <select value={img.viewType} onChange={(e) => changeView(img, e.target.value as ViewType)} aria-label="View type">
                        {Object.entries(VIEW_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select>
                      <button className="link danger" onClick={() => remove(img)}>Remove</button>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          )
        })}
        {images.some((i) => i.phase === 'AFTER') && (
          <p className="muted small">After-pruning photos are stored. Before/after comparison and the inspection report are not built yet (Milestone 2, next step).</p>
        )}
      </section>

      <form className="card" onSubmit={save}>
        <h2>Tree record</h2>
        <div className="grid2">
          <label>Tree ID / tag<input required value={tree.tag} onChange={(e) => set('tag', e.target.value)} /></label>
          <label>Species<input value="Live Oak" disabled /></label>
          <label>Location<input value={tree.locationText ?? ''} onChange={(e) => set('locationText', e.target.value)} /></label>
          <label>Overall condition
            <select value={tree.condition} onChange={(e) => set('condition', e.target.value as Condition)}>
              <option value="UNKNOWN">Not sure</option><option value="GOOD">Good</option><option value="FAIR">Fair</option><option value="POOR">Poor</option>
            </select>
          </label>
          {mode === 'pro' && <>
            <label>Latitude<input type="number" step="any" value={tree.latitude ?? ''} onChange={(e) => set('latitude', e.target.value === '' ? undefined : Number(e.target.value))} /></label>
            <label>Longitude<input type="number" step="any" value={tree.longitude ?? ''} onChange={(e) => set('longitude', e.target.value === '' ? undefined : Number(e.target.value))} /></label>
          </>}
          <label>{mode === 'basic' ? 'Your name' : 'Inspector'}<input value={tree.inspector ?? ''} onChange={(e) => set('inspector', e.target.value)} /></label>
          <label>Assessment date/time
            <input type="datetime-local" value={tree.assessedAt ? toLocalInput(tree.assessedAt) : ''}
              onChange={(e) => set('assessedAt', e.target.value ? new Date(e.target.value).toISOString() : undefined)} />
          </label>
        </div>
        <label>{mode === 'basic' ? 'What have you noticed?' : 'Inspection notes'}
          <textarea rows={4} value={tree.notes ?? ''} onChange={(e) => set('notes', e.target.value)} />
        </label>
        <div className="actions">
          <button className="primary" type="submit">Save</button>
          {saved && <span className="ok">Saved</span>}
          <div className="spacer" />
          <button type="button" className="link danger" onClick={removeTree}>Delete tree</button>
        </div>
      </form>
    </div>
  )
}

function toLocalInput(iso: string): string {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
