import { QueryCache, QueryClient } from '@tanstack/react-query'
import { ApiError } from '@/lib/api'

declare module '@tanstack/react-query' {
  interface Register {
    // A query that may fail quietly names its failure here; it's logged once below
    queryMeta: { errorMessage?: string }
  }
}

/** A query client that logs failed queries with a meta.errorMessage. */
export function createQueryClient({ retry = true }: { retry?: boolean } = {}): QueryClient {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (query.meta?.errorMessage) console.error(query.meta.errorMessage, error)
      },
    }),
    defaultOptions: {
      queries: {
        // Client errors (4xx) won't change on retry; anything else gets up to 3 retries
        retry: (failureCount, error) =>
          retry && !(error instanceof ApiError && error.status >= 400 && error.status < 500) && failureCount < 3,
      },
    },
  })
}

export const queryClient = createQueryClient()
