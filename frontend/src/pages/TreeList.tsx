import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api, type Condition, type TreeSummary } from '../api'
import { useSettings } from '../settings'

export default function TreeList() {
  const { mode, userName } = useSettings()
  const nav = useNavigate()
  const [trees, setTrees] = useState<TreeSummary[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tag, setTag] = useState('')
  const [location, setLocation] = useState('')
  const [condition, setCondition] = useState<Condition>('UNKNOWN')

  useEffect(() => { api.listTrees().then(setTrees).catch((e) => setError(e.message)) }, [])

  async function create(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    try {
      const t = await api.createTree({ tag, locationText: location, condition, inspector: userName || undefined })
      nav(`/trees/${t.id}`)
    } catch (err) { setError((err as Error).message) }
  }

  return (
    <div className="page">
      <h1>Trees</h1>
      <p className="muted">
        {mode === 'basic'
          ? 'Add a tree, take a few photos from different sides, then mark the branches you are concerned about.'
          : 'Tree records for assessment, pruning plans and inspection. First release supports Live Oak only.'}
      </p>

      <form className="card row-form" onSubmit={create}>
        <h2>New tree</h2>
        <label>Tree ID / tag<input required value={tag} onChange={(e) => setTag(e.target.value)} placeholder={mode === 'basic' ? 'e.g. Front yard oak' : 'e.g. LO-0142'} /></label>
        <label>Location<input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Address or description" /></label>
        <label>Overall condition
          <select value={condition} onChange={(e) => setCondition(e.target.value as Condition)}>
            <option value="UNKNOWN">Not sure</option><option value="GOOD">Good</option><option value="FAIR">Fair</option><option value="POOR">Poor</option>
          </select>
        </label>
        <label>Species<input value="Live Oak" disabled /></label>
        <button className="primary" type="submit">Create tree</button>
      </form>

      {error && <p className="error">{error}</p>}
      {trees === null ? <p>Loading…</p> : trees.length === 0 ? <p className="muted">No trees yet.</p> : (
        <table className="table">
          <thead><tr><th>Tree</th><th>Location</th><th>Condition</th><th>Photos (before / after)</th><th>Updated</th></tr></thead>
          <tbody>
            {trees.map(({ tree, beforePhotoCount, afterPhotoCount }) => (
              <tr key={tree.id}>
                <td><Link to={`/trees/${tree.id}`}>{tree.tag}</Link></td>
                <td>{tree.locationText}</td>
                <td>{tree.condition.toLowerCase()}</td>
                <td>{beforePhotoCount} / {afterPhotoCount}</td>
                <td>{new Date(tree.updatedAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
