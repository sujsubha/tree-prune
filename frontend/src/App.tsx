import { useEffect, useState } from 'react'
import { Link, Route, Routes } from 'react-router-dom'
import { api } from './api'
import { useSettings } from './settings'
import TreeList from './pages/TreeList'
import TreeDetail from './pages/TreeDetail'
import Annotate from './pages/Annotate'
import PlanReview from './pages/PlanReview'

export default function App() {
  const { mode, setMode, userName, setUserName } = useSettings()
  const [cv, setCv] = useState<string>('checking…')

  useEffect(() => {
    api.systemStatus()
      .then((s) => setCv(s.cvService.status === 'NO_MODEL' ? 'AI detection: no model yet (manual marking only)'
        : s.cvService.status === 'UNREACHABLE' ? 'AI detection: service offline (manual marking only)'
        : `AI detection: ${s.cvService.status}`))
      .catch(() => setCv('Backend unreachable'))
  }, [])

  return (
    <div className={`app mode-${mode}`}>
      <header className="topbar no-print">
        <Link to="/" className="brand">
          <img src="/favicon.svg" alt="" width={26} height={26} /> TreePrune <span className="muted">Live Oak</span>
        </Link>
        <span className="cv-status small">{cv}</span>
        <div className="spacer" />
        <div className="mode-toggle" role="group" aria-label="Experience mode">
          <button className={mode === 'basic' ? 'on' : ''} onClick={() => setMode('basic')} aria-pressed={mode === 'basic'}>Basic</button>
          <button className={mode === 'pro' ? 'on' : ''} onClick={() => setMode('pro')} aria-pressed={mode === 'pro'}>Professional</button>
        </div>
        <label className="user small">
          Your name
          <input value={userName} onChange={(e) => setUserName(e.target.value)} placeholder="e.g. J. Rivera, ISA TX-1234" />
        </label>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<TreeList />} />
          <Route path="/trees/:treeId" element={<TreeDetail />} />
          <Route path="/trees/:treeId/annotate" element={<Annotate />} />
          <Route path="/trees/:treeId/plan" element={<PlanReview />} />
          <Route path="*" element={<p>Page not found. <Link to="/">Back to trees</Link></p>} />
        </Routes>
      </main>
    </div>
  )
}
