import type { PartKind } from '../types'
import { useBuild } from './useBuild'

/** Choose on a step: put the part in the build and stay on the step. */
export function useChoose(type: PartKind): (partId: string) => void {
  const { selectPart } = useBuild()
  return (partId) => selectPart(type, partId)
}
