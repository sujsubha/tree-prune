import { useEffect, useState } from 'react'
import { Link as RouterLink, Route, Routes } from 'react-router-dom'
import { AppBar, Box, Chip, Container, Link, TextField, ToggleButton, ToggleButtonGroup, Toolbar, Typography } from '@mui/material'
import { api } from './api'
import { useSettings, type Mode } from './settings'
import TreeList from './pages/TreeList'
import TreeDetail from './pages/TreeDetail'
import Annotate from './pages/Annotate'
import PlanReview from './pages/PlanReview'

export default function App() {
  const { mode, setMode, userName, setUserName } = useSettings()
  const [cv, setCv] = useState<{ label: string; ok: boolean }>({ label: 'Checking AI service…', ok: false })

  useEffect(() => {
    api.systemStatus()
      .then((s) => setCv(
        s.cvService.status === 'NO_MODEL' ? { label: 'AI detection: no model yet (manual marking)', ok: false }
          : s.cvService.status === 'UNREACHABLE' ? { label: 'AI service offline (manual marking)', ok: false }
          : { label: `AI detection: ${s.cvService.status}`, ok: true }))
      .catch(() => setCv({ label: 'Backend unreachable', ok: false }))
  }, [])

  return (
    <Box className={`mode-${mode}`} sx={{ minHeight: '100vh' }}>
      <AppBar position="sticky" color="inherit" elevation={0} sx={{ borderBottom: 1, borderColor: 'divider' }} className="no-print">
        <Toolbar sx={{ gap: 2, flexWrap: 'wrap', py: 1 }}>
          <Link component={RouterLink} to="/" underline="none" color="inherit" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <img src="/favicon.svg" alt="" width={26} height={26} />
            <Typography variant="h6" component="span" fontWeight={700}>TreePrune</Typography>
            <Typography component="span" color="text.secondary">Live Oak</Typography>
          </Link>
          <Chip size="small" variant="outlined" color={cv.ok ? 'success' : 'default'} label={cv.label} />
          <Box sx={{ flex: 1 }} />
          <ToggleButtonGroup size="small" exclusive value={mode} onChange={(_, m: Mode | null) => m && setMode(m)} aria-label="Experience mode" color="primary">
            <ToggleButton value="basic">Basic</ToggleButton>
            <ToggleButton value="pro">Professional</ToggleButton>
          </ToggleButtonGroup>
          <TextField label="Your name" value={userName} onChange={(e) => setUserName(e.target.value)}
            placeholder="e.g. J. Rivera, ISA TX-1234" sx={{ width: 240 }} fullWidth={false} />
        </Toolbar>
      </AppBar>
      <Container maxWidth="xl" sx={{ py: 2 }}>
        <Routes>
          <Route path="/" element={<TreeList />} />
          <Route path="/trees/:treeId" element={<TreeDetail />} />
          <Route path="/trees/:treeId/annotate" element={<Annotate />} />
          <Route path="/trees/:treeId/plan" element={<PlanReview />} />
          <Route path="*" element={<Typography>Page not found. <Link component={RouterLink} to="/">Back to trees</Link></Typography>} />
        </Routes>
      </Container>
    </Box>
  )
}
