// The five parts of a rig, in rig order. Shared by the builder, the Community
// Rack and the shop components.
export type PartKind = 'rod' | 'reel' | 'line' | 'leader' | 'tippet'

export const PART_KINDS: readonly PartKind[] = ['rod', 'reel', 'line', 'leader', 'tippet']

export const PART_LABELS = {
  rod: 'Rod',
  reel: 'Reel',
  line: 'Line',
  leader: 'Leader',
  tippet: 'Tippet',
} as const satisfies Record<PartKind, string>

export type PartLabel = (typeof PART_LABELS)[PartKind]
