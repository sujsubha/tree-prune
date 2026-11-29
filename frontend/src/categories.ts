import type { Category, ReviewStatus, SafetyFlag, ViewType } from './api'

// Colour is never the only signal: every category also has a shape, a letter and a text label.
export interface CategoryInfo {
  label: string
  short: string
  color: string
  shape: 'circle' | 'diamond' | 'triangle' | 'square'
  basicHelp: string
  proHelp: string
}

export const CATEGORIES: Record<Category, CategoryInfo> = {
  DEADWOOD: {
    label: 'Possible deadwood', short: 'D', color: '#c62828', shape: 'circle',
    basicHelp: 'Branches with no leaves, dry or peeling bark, or dead tips may be dead. A photo cannot confirm this: compare with the rest of the canopy in the growing season, or ask an arborist.',
    proHelp: 'Candidate dead or dying wood. Confirm on site (bark, buds, cambium) before approval.',
  },
  CROSSING_RUBBING: {
    label: 'Crossing / rubbing', short: 'X', color: '#e46a00', shape: 'diamond',
    basicHelp: 'Branches that cross or touch can rub through the bark over time. Often only one of the two (or neither) should be removed, and that is a judgement call for a professional.',
    proHelp: 'Crossing, rubbing or competing branches. Decide which, if either, to remove; mark the other branch with a note.',
  },
  LOW_CLEARANCE: {
    label: 'Low clearance', short: 'L', color: '#1565c0', shape: 'triangle',
    basicHelp: 'Branches over a walkway, driveway or roof. Being low is not by itself a reason to cut: record what needs clearance and how much, and consider the tree\'s structure first.',
    proHelp: 'Clearance pruning. Record the clearance reason and target height; prefer reduction cuts and avoid over-lifting.',
  },
  OTHER: {
    label: 'Other', short: 'O', color: '#6a4c93', shape: 'square',
    basicHelp: 'Something else you want an arborist to look at. Describe it in the notes.',
    proHelp: 'Other pruning objective. Describe the objective in the reason field.',
  },
}

export const APPROVED_COLOR = '#2e7d32'
export const REJECTED_COLOR = '#757575'

export const STATUS_LABEL: Record<ReviewStatus, string> = {
  PROPOSED: 'Proposed (not approved)',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
}

export const SAFETY_FLAGS: Record<SafetyFlag, { label: string; help: string }> = {
  POWER_LINES: { label: 'Near power lines', help: 'Within about 10 ft of overhead lines. Only utility line-clearance crews should work here.' },
  LARGE_LIMB: { label: 'Large limb', help: 'Roughly thicker than 4 in (10 cm), or heavy enough to cause damage when it falls.' },
  OVERHEAD_WORK: { label: 'Overhead / needs a ladder', help: 'The cut is above head height or needs a ladder, climbing or a lift.' },
  NEAR_STRUCTURE: { label: 'Could fall on something', help: 'A roof, car, fence, people or anything else could be hit.' },
  STRUCTURAL_DEFECT_UNCERTAIN: { label: 'Crack, decay or unsure', help: 'Cracks, cavities, fungus, splits, or you are simply not sure.' },
}

export const VIEW_TYPES: Record<ViewType, string> = {
  FULL_TREE: 'Full tree',
  TRUNK: 'Main trunk',
  SCAFFOLD: 'Scaffold branches',
  LOWER_CANOPY: 'Lower canopy',
  BRANCH_DETAIL: 'Branch close-up',
  OTHER: 'Other',
}

export const CLEARANCE_REASONS: Record<string, string> = {
  WALKWAY: 'Walkway / sidewalk',
  DRIVEWAY: 'Driveway / street',
  ROOF: 'Roof',
  STRUCTURE: 'Other structure',
  SIGNAGE: 'Sign or light',
  SIGHTLINE: 'Visibility / sightline',
  OTHER: 'Other',
}
