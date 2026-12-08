import { PART_KINDS } from '@/types/parts'
import type { Build, Catalog, PartKind } from '../types'

// The API's id field for each part, in saved builds and compatibility queries
export const PART_ID_FIELDS = {
  rod: 'rodId',
  reel: 'reelId',
  line: 'flyLineId',
  leader: 'leaderId',
  tippet: 'tippetId',
} as const satisfies Record<PartKind, string>

export type PartIdField = (typeof PART_ID_FIELDS)[PartKind]

/** The UI's part id. Database ids are only unique within a table. */
export function partId(kind: PartKind, dbId: number): string {
  return `${kind}-${dbId}`
}

/** The build's database ids by API field; parts the catalog no longer has are left out. */
export function buildPartIds(build: Build, getPart: Catalog['getPart']): Partial<Record<PartIdField, number>> {
  const ids: Partial<Record<PartIdField, number>> = {}
  for (const kind of PART_KINDS) {
    const dbId = getPart(build[kind])?.dbId
    if (dbId !== undefined) ids[PART_ID_FIELDS[kind]] = dbId
  }
  return ids
}
