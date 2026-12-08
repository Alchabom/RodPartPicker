import { PART_KINDS } from '@/types/parts'
import { COMPONENT_INFO } from './components'
import type { Build, PartKind } from '../types'

/**
 * The step after `from` that still needs a part: the first empty one after it,
 * wrapping around to any skipped earlier, or the summary when all five are picked.
 */
export function nextStep(build: Build, from: PartKind): PartKind | 'summary' {
  const at = PART_KINDS.indexOf(from)
  const rest = [...PART_KINDS.slice(at + 1), ...PART_KINDS.slice(0, at + 1)]
  return rest.find((type) => !build[type]) ?? 'summary'
}

export interface NextAction {
  target: PartKind | 'summary'
  label: string
}

/**
 * The step's Next button: where it goes and what it says. Null while the step
 * is empty, so Next only shows once you've picked something; then Next: line,
 * or Review rig when every step is picked. A part the catalog no longer has
 * counts as empty.
 */
export function nextAction(
  build: Build,
  from: PartKind,
  getPart: (id: string | undefined) => unknown,
): NextAction | null {
  const live: Build = Object.fromEntries(Object.entries(build).filter(([, id]) => getPart(id)))
  if (!live[from]) return null
  const target = nextStep(live, from)
  if (target === 'summary') return { target, label: 'Review rig' }
  return { target, label: `Next: ${COMPONENT_INFO[target].label.toLowerCase()}` }
}

/** Every step but the rod waits for a rod, since everything is matched to it. */
export function isStepLocked(type: PartKind, hasRod: boolean): boolean {
  return type !== 'rod' && !hasRod
}
