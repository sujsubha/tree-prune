import { useEffect, useMemo, useState } from 'react'
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom'
import {
  Alert, Box, Button, Card, CardContent, Chip, IconButton, Link, Stack, TextField, Tooltip, Typography,
} from '@mui/material'
import { api, type Condition, type Cut, type Phase, type Tree, type TreeImage, type ViewType } from '../api'
import { VIEW_TYPES } from '../categories'
import { SelectField } from '../components/Fields'
import { useSettings } from '../settings'
import { CONDITIONS } from './TreeList'

const PHASE_LABEL: Record<Phase, string> = { BEFORE: 'Before pruning', DURING: 'During work', AFTER: 'After pruning' }

export default function TreeDetail() {
  const { treeId } = useParams() as { treeId: string }
  const { mode } = useSettings()
  const nav = useNavigate()
  const [tree, setTree] = useState<Tree | null>(null)
  const [images, setImages] = useState<TreeImage[]>([])
  const [cuts, setCuts] = useState<Cut[]>([])
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [phase, setPhase] = useState<Phase>('BEFORE')
  const [viewType, setViewType] = useState<ViewType>('FULL_TREE')

  useEffect(() => {
    api.getTree(treeId).then(setTree).catch((e) => setError(e.message))
    api.listImages(treeId).then(setImages).catch((e) => setError(e.message))
    api.currentPlan(treeId).then((p) => setCuts(p.cuts)).catch(() => setCuts([]))
  }, [treeId])

  const cutsPerImage = useMemo(() => {
    const m = new Map<string, number>()
    cuts.forEach((c) => m.set(c.imageId, (m.get(c.imageId) ?? 0) + 1))
    return m
  }, [cuts])

  if (!tree) return <Box>{error ? <Alert severity="error">{error}</Alert> : 'Loading…'}</Box>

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
    <Box sx={{ maxWidth: 1100, mx: 'auto' }}>
      <Link component={RouterLink} to="/">← Trees</Link>
      <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} sx={{ my: 1 }}>
        <Typography variant="h1">{tree.tag}</Typography>
        <Stack direction="row" gap={1}>
          <Button variant="contained" component={RouterLink} to={`/trees/${treeId}/annotate`} disabled={!before.length}>
            {mode === 'basic' ? 'Mark branches of concern' : 'Annotate & plan cuts'}
          </Button>
          <Button variant="outlined" component={RouterLink} to={`/trees/${treeId}/plan`}>Review plan</Button>
        </Stack>
      </Stack>
      {!before.length && <Alert severity="info" sx={{ mb: 2 }}>Upload at least one “before pruning” photo to start marking.</Alert>}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="h2" gutterBottom>Photos</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {mode === 'basic'
              ? 'Take several photos: the whole tree from two or three sides, the trunk, the lower branches, and close-ups of anything that worries you. One photo is never enough to judge a tree.'
              : 'Recommended set: full tree (2–4 aspects), trunk/root flare, scaffold unions, lower canopy, and detail shots of each candidate branch.'}
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} gap={2} alignItems={{ sm: 'center' }} sx={{ mb: 2 }}>
            <SelectField label="Stage" value={phase} onChange={(e) => setPhase(e.target.value as Phase)} options={PHASE_LABEL} sx={{ maxWidth: 200 }} />
            <SelectField label="View" value={viewType} onChange={(e) => setViewType(e.target.value as ViewType)} options={VIEW_TYPES} sx={{ maxWidth: 200 }} />
            <Button variant="contained" component="label" disabled={uploading} sx={{ flexShrink: 0 }}>
              {uploading ? 'Uploading…' : 'Add photos'}
              <input hidden type="file" accept="image/jpeg,image/png,image/webp" multiple
                onChange={(e) => { upload(e.target.files); e.target.value = '' }} />
            </Button>
            <Typography variant="caption" color="text.secondary">JPEG, PNG or WebP, up to 25 MB each. Select several at once.</Typography>
          </Stack>

          {(['BEFORE', 'DURING', 'AFTER'] as Phase[]).map((ph) => {
            const list = images.filter((i) => i.phase === ph)
            if (!list.length) return null
            return (
              <Box key={ph} sx={{ mb: 2 }}>
                <Typography variant="h3" sx={{ mb: 1 }}>{PHASE_LABEL[ph]} <Typography component="span" color="text.secondary">({list.length})</Typography></Typography>
                <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))' }}>
                  {list.map((img) => {
                    const n = cutsPerImage.get(img.id) ?? 0
                    return (
                      <Card key={img.id} className="thumb">
                        <Box sx={{ position: 'relative' }}>
                          <a href={img.contentUrl} target="_blank" rel="noreferrer">
                            <img src={img.contentUrl} alt={img.originalName ?? ''} loading="lazy" />
                          </a>
                          {n > 0 && <Chip size="small" color="primary" label={`${n} cut${n > 1 ? 's' : ''} marked`} sx={{ position: 'absolute', top: 6, left: 6 }} />}
                        </Box>
                        <Stack direction="row" alignItems="center" gap={0.5} sx={{ p: 0.75 }}>
                          <SelectField label="View" value={img.viewType} onChange={(e) => changeView(img, e.target.value as ViewType)} options={VIEW_TYPES} />
                          <Tooltip title="Remove photo">
                            <IconButton aria-label="Remove photo" size="small" color="error" onClick={() => remove(img)}>✕</IconButton>
                          </Tooltip>
                        </Stack>
                      </Card>
                    )
                  })}
                </Box>
              </Box>
            )
          })}
          {images.some((i) => i.phase === 'AFTER') && (
            <Typography variant="caption" color="text.secondary">After-pruning photos are stored. Before/after comparison and the inspection report are not built yet.</Typography>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent component="form" onSubmit={save}>
          <Typography variant="h2" gutterBottom>Tree record</Typography>
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, mb: 2 }}>
            <TextField label="Tree ID / tag" required value={tree.tag} onChange={(e) => set('tag', e.target.value)} />
            <TextField label="Species" value="Live Oak" disabled />
            <TextField label="Location" value={tree.locationText ?? ''} onChange={(e) => set('locationText', e.target.value)} />
            <SelectField label="Overall condition" value={tree.condition} onChange={(e) => set('condition', e.target.value as Condition)} options={CONDITIONS} />
            {mode === 'pro' && <>
              <TextField label="Latitude" type="number" value={tree.latitude ?? ''} onChange={(e) => set('latitude', e.target.value === '' ? undefined : Number(e.target.value))} />
              <TextField label="Longitude" type="number" value={tree.longitude ?? ''} onChange={(e) => set('longitude', e.target.value === '' ? undefined : Number(e.target.value))} />
            </>}
            <TextField label={mode === 'basic' ? 'Your name' : 'Inspector'} value={tree.inspector ?? ''} onChange={(e) => set('inspector', e.target.value)} />
            <TextField label="Assessment date/time" type="datetime-local" slotProps={{ inputLabel: { shrink: true } }}
              value={tree.assessedAt ? toLocalInput(tree.assessedAt) : ''}
              onChange={(e) => set('assessedAt', e.target.value ? new Date(e.target.value).toISOString() : undefined)} />
          </Box>
          <TextField label={mode === 'basic' ? 'What have you noticed?' : 'Inspection notes'} multiline minRows={3}
            value={tree.notes ?? ''} onChange={(e) => set('notes', e.target.value)} sx={{ mb: 2 }} />
          <Stack direction="row" alignItems="center" gap={2}>
            <Button type="submit" variant="contained">Save</Button>
            {saved && <Typography color="success.main" fontWeight={600}>Saved</Typography>}
            <Box sx={{ flex: 1 }} />
            <Button color="error" onClick={removeTree}>Delete tree</Button>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  )
}

function toLocalInput(iso: string): string {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
