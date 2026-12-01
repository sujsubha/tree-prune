import { useEffect, useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import {
  Alert, Box, Button, Card, CardContent, Link, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography,
} from '@mui/material'
import { api, type Condition, type TreeSummary } from '../api'
import { SelectField } from '../components/Fields'
import { useSettings } from '../settings'

export const CONDITIONS: Record<Condition, string> = { UNKNOWN: 'Not sure', GOOD: 'Good', FAIR: 'Fair', POOR: 'Poor' }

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
    <Box sx={{ maxWidth: 1000, mx: 'auto' }}>
      <Typography variant="h1" gutterBottom>Trees</Typography>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        {mode === 'basic'
          ? 'Add a tree, take a few photos from different sides, then mark the branches you are concerned about.'
          : 'Tree records for assessment, pruning plans and inspection. First release supports Live Oak only.'}
      </Typography>

      <Card sx={{ mb: 2 }}>
        <CardContent component="form" onSubmit={create}>
          <Typography variant="h2" gutterBottom>New tree</Typography>
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '1.2fr 1.6fr 1fr 1fr auto' }, alignItems: 'center' }}>
            <TextField label="Tree ID / tag" required value={tag} onChange={(e) => setTag(e.target.value)}
              placeholder={mode === 'basic' ? 'e.g. Front yard oak' : 'e.g. LO-0142'} />
            <TextField label="Location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Address or description" />
            <SelectField label="Overall condition" value={condition} onChange={(e) => setCondition(e.target.value as Condition)} options={CONDITIONS} />
            <TextField label="Species" value="Live Oak" disabled />
            <Button type="submit" variant="contained">Create tree</Button>
          </Box>
        </CardContent>
      </Card>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {trees === null ? <Typography>Loading…</Typography> : trees.length === 0 ? <Typography color="text.secondary">No trees yet.</Typography> : (
        <Card>
          <Table size="small">
            <TableHead><TableRow><TableCell>Tree</TableCell><TableCell>Location</TableCell><TableCell>Condition</TableCell><TableCell>Photos (before / after)</TableCell><TableCell>Updated</TableCell></TableRow></TableHead>
            <TableBody>
              {trees.map(({ tree, beforePhotoCount, afterPhotoCount }) => (
                <TableRow key={tree.id} hover>
                  <TableCell><Link component={RouterLink} to={`/trees/${tree.id}`} fontWeight={600}>{tree.tag}</Link></TableCell>
                  <TableCell>{tree.locationText}</TableCell>
                  <TableCell>{CONDITIONS[tree.condition]}</TableCell>
                  <TableCell>{beforePhotoCount} / {afterPhotoCount}</TableCell>
                  <TableCell>{new Date(tree.updatedAt).toLocaleString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </Box>
  )
}
