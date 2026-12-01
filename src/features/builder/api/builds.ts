// Saved builds live in the API (/api/builds). All routes require sign-in.
import { apiFetch } from '@/lib/api'
import { PART_KINDS } from '@/types/parts'
import type { Build, Catalog } from '../types'
import { PART_ID_FIELDS, buildPartIds, partId, type PartIdField } from '../utils/partIds'

// The API's BuildIn: a name of 1 to BUILD_NAME_MAX characters once trimmed
export const BUILD_NAME_MAX = 120

export type BuildInput = { name: string } & Record<PartIdField, number | null>

export interface SavedBuild extends BuildInput {
  id: number
  publishedId?: number | null
  createdAt: string
  updatedAt: string
}

export const buildKeys = {
  all: ['builds'] as const,
  list: () => ['builds', 'list'] as const,
  detail: (id: number) => ['builds', id] as const,
  published: (id: number) => ['builds', id, 'published'] as const,
}

export function listBuilds(signal?: AbortSignal): Promise<SavedBuild[]> {
  return apiFetch<SavedBuild[]>('/builds', { signal })
}

export function getBuild(id: number, signal?: AbortSignal): Promise<SavedBuild> {
  return apiFetch<SavedBuild>(`/builds/${id}`, { signal })
}

export function createBuild(input: BuildInput): Promise<SavedBuild> {
  return apiFetch<SavedBuild>('/builds', { method: 'POST', body: JSON.stringify(input) })
}

// PUT replaces the whole build, so the input always carries all five part ids
export async function updateBuild(id: number, input: BuildInput): Promise<void> {
  await apiFetch(`/builds/${id}`, { method: 'PUT', body: JSON.stringify(input) })
}

export async function deleteBuild(id: number): Promise<void> {
  await apiFetch(`/builds/${id}`, { method: 'DELETE' })
}

export function toBuild(saved: SavedBuild): Build {
  const build: Build = {}
  for (const kind of PART_KINDS) {
    const id = saved[PART_ID_FIELDS[kind]]
    if (id !== null) build[kind] = partId(kind, id)
  }
  return build
}

export function toBuildIn(build: Build, name: string, getPart: Catalog['getPart']): BuildInput {
  const ids = buildPartIds(build, getPart)
  return {
    name: name.trim(),
    rodId: ids.rodId ?? null,
    reelId: ids.reelId ?? null,
    flyLineId: ids.flyLineId ?? null,
    leaderId: ids.leaderId ?? null,
    tippetId: ids.tippetId ?? null,
  }
}
