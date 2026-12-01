// Compatibility decisions come from the API (GET /api/compatibility/*), so the
// rules live in one place: api/app/compatibility/rules.py.
import { apiFetch } from '@/lib/api'
import { PART_KINDS } from '@/types/parts'
import type { PartKind } from '../types'
import type { PartIdField } from '../utils/partIds'

interface CompatiblePartsResponse extends Record<PartKind, number[]> {
  recommendedLine: number[]
  heavierLine: number[]
  notCompatible: Record<PartKind, number[]>
}

export interface CompatibleParts {
  matches: Record<PartKind, Set<number>>
  recommendedLines: Set<number>
  heavierLines: Set<number> // one weight up, for fast rods
  notCompatible: Record<PartKind, Set<number>> // empty until another part is picked
}

export interface BuildWarning {
  code: string
  message: string
}

export const compatibilityKeys = {
  all: ['compatibility'] as const,
  check: (query: string) => ['compatibility', 'check', query] as const,
  parts: (query: string) => ['compatibility', 'parts', query] as const,
}

export async function fetchCompatibleParts(query: string, signal?: AbortSignal): Promise<CompatibleParts> {
  const data = await apiFetch<CompatiblePartsResponse>(`/compatibility/parts?${query}`, { signal })
  const sets = (ids: Record<PartKind, number[]>) =>
    Object.fromEntries(PART_KINDS.map((kind) => [kind, new Set(ids[kind])])) as Record<PartKind, Set<number>>
  return {
    matches: sets(data),
    recommendedLines: new Set(data.recommendedLine),
    heavierLines: new Set(data.heavierLine),
    notCompatible: sets(data.notCompatible),
  }
}

// A plain string, so components can compare builds and use it as an effect dependency
export function toBuildQuery(ids: Partial<Record<PartIdField, number>>): string {
  const params = new URLSearchParams()
  for (const [name, id] of Object.entries(ids)) {
    if (id !== undefined) params.set(name, String(id))
  }
  return params.toString()
}

export async function checkBuild(query: string, signal?: AbortSignal): Promise<BuildWarning[]> {
  const data = await apiFetch<{ warnings: BuildWarning[] }>(`/compatibility/check?${query}`, { signal })
  return data.warnings
}
