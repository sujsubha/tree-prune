// Typed client for the TreePrune backend. Contract: docs/04-api.md
import { getUserName } from './settings'

export type Condition = 'GOOD' | 'FAIR' | 'POOR' | 'UNKNOWN'
export type Phase = 'BEFORE' | 'DURING' | 'AFTER'
export type ViewType = 'FULL_TREE' | 'TRUNK' | 'SCAFFOLD' | 'LOWER_CANOPY' | 'BRANCH_DETAIL' | 'OTHER'
export type Category = 'DEADWOOD' | 'CROSSING_RUBBING' | 'LOW_CLEARANCE' | 'OTHER'
export type ReviewStatus = 'PROPOSED' | 'APPROVED' | 'REJECTED'
export type SafetyFlag = 'POWER_LINES' | 'LARGE_LIMB' | 'OVERHEAD_WORK' | 'NEAR_STRUCTURE' | 'STRUCTURAL_DEFECT_UNCERTAIN'
export type PlanStatus = 'DRAFT' | 'APPROVED' | 'SUPERSEDED'

export interface Point { x: number; y: number }

export interface Tree {
  id: string
  tag: string
  speciesCode: string
  siteId?: string
  locationText?: string
  latitude?: number
  longitude?: number
  condition: Condition
  inspector?: string
  assessedAt?: string
  notes?: string
  createdAt: string
  updatedAt: string
}
export interface TreeSummary { tree: Tree; beforePhotoCount: number; afterPhotoCount: number }
export type TreeInput = Omit<Tree, 'id' | 'createdAt' | 'updatedAt' | 'speciesCode'> & { speciesCode?: string }

export interface TreeImage {
  id: string
  treeId: string
  phase: Phase
  viewType: ViewType
  caption?: string
  originalName?: string
  contentType: string
  sizeBytes: number
  widthPx?: number
  heightPx?: number
  uploadedBy?: string
  uploadedAt: string
  contentUrl: string
}

export interface Branch {
  id: string
  treeId: string
  imageId: string
  label: string
  category: Category
  path: Point[]
  source: 'MANUAL' | 'AI'
  aiConfidence?: number
  notes?: string
}
export interface BranchInput { imageId: string; category: Category; path: Point[]; notes?: string }

export interface Cut {
  id: string
  planId: string
  imageId: string
  branchId?: string
  label: string
  category: Category
  x: number
  y: number
  reason?: string
  notes?: string
  source: 'MANUAL' | 'AI'
  aiConfidence?: number
  safetyFlags: SafetyFlag[]
  requiresProfessional: boolean
  clearanceReason?: string
  desiredClearanceFt?: number
  reviewStatus: ReviewStatus
  reviewedBy?: string
  reviewedAt?: string
  reviewNote?: string
  createdBy?: string
}
export interface CutInput {
  imageId: string
  branchId?: string | null
  category: Category
  x: number
  y: number
  reason?: string
  notes?: string
  safetyFlags?: SafetyFlag[]
  clearanceReason?: string | null
  desiredClearanceFt?: number | null
}

export interface Plan {
  id: string
  treeId: string
  version: number
  status: PlanStatus
  title?: string
  notes?: string
  createdAt: string
  approvedBy?: string
  approvedAt?: string
}
export interface Warning { code: string; severity: 'INFO' | 'CAUTION' | 'STOP'; message: string; source: string }
export interface PlanView {
  plan: Plan
  cuts: Cut[]
  summary: { totalCuts: number; approved: number; rejected: number; proposed: number; requiresProfessional: number }
  warnings: Warning[]
}
export interface AuditEvent { id: string; entityType: string; entityId: string; action: string; actor?: string; detail?: Record<string, unknown>; createdAt: string }

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { 'X-User-Name': getUserName() }
  let payload: BodyInit | undefined
  if (body instanceof FormData) payload = body
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body) }
  const res = await fetch(url, { method, headers, body: payload })
  if (!res.ok) {
    let msg = `${res.status} ${res.statusText}`
    try { const j = await res.json(); if (j.message) msg = j.message } catch { /* not json */ }
    throw new ApiError(res.status, msg)
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export const api = {
  systemStatus: () => request<{ backend: string; cvService: { status: string; model?: string | null } }>('GET', '/api/system/status'),

  listTrees: () => request<TreeSummary[]>('GET', '/api/trees'),
  getTree: (id: string) => request<Tree>('GET', `/api/trees/${id}`),
  createTree: (t: TreeInput) => request<Tree>('POST', '/api/trees', t),
  updateTree: (id: string, t: TreeInput) => request<Tree>('PUT', `/api/trees/${id}`, t),
  deleteTree: (id: string) => request<void>('DELETE', `/api/trees/${id}`),

  listImages: (treeId: string, phase?: Phase) =>
    request<TreeImage[]>('GET', `/api/trees/${treeId}/images${phase ? `?phase=${phase}` : ''}`),
  uploadImages: (treeId: string, files: File[], phase: Phase, viewType: ViewType, caption?: string) => {
    const fd = new FormData()
    files.forEach((f) => fd.append('files', f))
    fd.append('phase', phase)
    fd.append('viewType', viewType)
    if (caption) fd.append('caption', caption)
    return request<TreeImage[]>('POST', `/api/trees/${treeId}/images`, fd)
  },
  updateImage: (id: string, patch: Partial<Pick<TreeImage, 'phase' | 'viewType' | 'caption'>>) =>
    request<TreeImage>('PATCH', `/api/images/${id}`, patch),
  deleteImage: (id: string) => request<void>('DELETE', `/api/images/${id}`),

  listBranches: (treeId: string) => request<Branch[]>('GET', `/api/trees/${treeId}/branches`),
  createBranch: (treeId: string, b: BranchInput) => request<Branch>('POST', `/api/trees/${treeId}/branches`, b),
  updateBranch: (id: string, b: BranchInput) => request<Branch>('PUT', `/api/branches/${id}`, b),
  deleteBranch: (id: string) => request<void>('DELETE', `/api/branches/${id}`),

  listPlans: (treeId: string) => request<Plan[]>('GET', `/api/trees/${treeId}/plans`),
  currentPlan: (treeId: string) => request<PlanView>('GET', `/api/trees/${treeId}/plans/current`),
  newPlanVersion: (treeId: string) => request<PlanView>('POST', `/api/trees/${treeId}/plans`),
  getPlan: (planId: string) => request<PlanView>('GET', `/api/plans/${planId}`),
  approvePlan: (planId: string, notes?: string) => request<PlanView>('POST', `/api/plans/${planId}/approve`, { notes }),
  planAudit: (planId: string) => request<{ events: AuditEvent[] }>('GET', `/api/plans/${planId}/audit`),

  createCut: (planId: string, c: CutInput) => request<Cut>('POST', `/api/plans/${planId}/cuts`, c),
  updateCut: (id: string, c: CutInput) => request<Cut>('PUT', `/api/cuts/${id}`, c),
  deleteCut: (id: string) => request<void>('DELETE', `/api/cuts/${id}`),
  reviewCut: (id: string, decision: ReviewStatus, note?: string) =>
    request<Cut>('POST', `/api/cuts/${id}/review`, { decision, note }),
}

export function cutToInput(c: Cut): CutInput {
  return {
    imageId: c.imageId, branchId: c.branchId ?? null, category: c.category, x: c.x, y: c.y,
    reason: c.reason, notes: c.notes, safetyFlags: c.safetyFlags,
    clearanceReason: c.clearanceReason ?? null, desiredClearanceFt: c.desiredClearanceFt ?? null,
  }
}
