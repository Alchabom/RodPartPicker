// Query keys for the public published builds, shared by the catalog and the
// builder (which invalidates them after publishing)
import type { CatalogParams } from '@/lib/published'

export const publishedKeys = {
  all: ['published'] as const,
  list: (params: CatalogParams) => ['published', 'list', params] as const,
  detail: (id: number) => ['published', id] as const,
}
