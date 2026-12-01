import { PART_KINDS } from '@/types/parts'
import { NONE } from '@utils/format'
import type { Build, Catalog, Part } from '../types'

export { NONE }

export type Water = 'fresh' | 'salt' | 'both'

export const WATER_LABELS: Record<Water, string> = { fresh: 'Fresh', salt: 'Salt', both: 'Fresh & salt' }

export function capitalize(value: string | null): string {
  return value ? value[0].toUpperCase() + value.slice(1) : NONE
}

// 108 -> 9'0"
export function formatLength(inches: number): string {
  return `${Math.floor(inches / 12)}'${inches % 12}"`
}

/** "Sage R8 Core 590-4": the brand name, when the catalog has it, and the part name. */
export function partFullName(part: Pick<Part, 'brandId' | 'name'>, getBrand: Catalog['getBrand']): string {
  return [getBrand(part.brandId)?.name, part.name].filter(Boolean).join(' ')
}

/** The build's total price; parts with no price, or no longer in the catalog, count as 0. */
export function rigTotal(build: Build, getPart: Catalog['getPart']): number {
  return PART_KINDS.reduce((sum, kind) => sum + (getPart(build[kind])?.price ?? 0), 0)
}
