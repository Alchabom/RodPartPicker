import { Disc3, FishingRod, Link as LinkIcon, Minus, Spline } from 'lucide-react'
import { PART_KINDS, PART_LABELS } from '@/types/parts'
import type { ComponentInfo, PartKind } from '../types'

export const COMPONENT_INFO: Record<PartKind, ComponentInfo> = {
  rod: { type: 'rod', label: PART_LABELS.rod, plural: 'Rods', article: 'a', icon: FishingRod, specColumns: ['Length', 'Line Wt', 'Action', 'Water', 'Pieces'] },
  reel: { type: 'reel', label: PART_LABELS.reel, plural: 'Reels', article: 'a', icon: Disc3, specColumns: ['Line Wt', 'Water'] },
  line: { type: 'line', label: PART_LABELS.line, plural: 'Lines', article: 'a', icon: Spline, specColumns: ['Line Wt', 'Type', 'Head (gr)', 'Water'] },
  leader: { type: 'leader', label: PART_LABELS.leader, plural: 'Leaders', article: 'a', icon: LinkIcon, specColumns: ['Length', 'X-Size', 'Material', 'Test (lb)', 'Water'] },
  tippet: { type: 'tippet', label: PART_LABELS.tippet, plural: 'Tippets', article: 'a', icon: Minus, specColumns: ['X-Size', 'Material', 'Test (lb)', 'Spool (yd)'] },
}

// In rig order, the order of the build list and the builder's steps
export const COMPONENTS: ComponentInfo[] = PART_KINDS.map((kind) => COMPONENT_INFO[kind])

export function isPartKind(value: string | undefined): value is PartKind {
  return value !== undefined && value in COMPONENT_INFO
}

/** Info for an untrusted string such as a URL segment; undefined if it isn't a part kind. */
export function getComponentInfo(type: string | undefined): ComponentInfo | undefined {
  return isPartKind(type) ? COMPONENT_INFO[type] : undefined
}
