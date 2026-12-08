import { useQuery } from '@tanstack/react-query'
import { Outlet } from 'react-router'
import { ErrorRetry } from '@components/shop'
import { catalogKeys, fetchCatalog } from '../api/parts'
import { CatalogContext } from '../hooks/catalogContext'
import { BuilderSkeleton } from './BuilderSkeleton'

// Route layout for /builder/*: loads the parts catalog once and provides it
// to the child routes through useCatalog()
export function BuilderLayout() {
  const { data: catalog, error, isFetching, refetch } = useQuery({
    queryKey: catalogKeys.all,
    queryFn: ({ signal }) => fetchCatalog(signal),
    staleTime: Infinity,
  })

  if (!catalog && (!error || isFetching)) {
    return <BuilderSkeleton label="Loading parts" />
  }

  if (!catalog) {
    return <ErrorRetry title="Couldn't load parts" error={error} onRetry={() => refetch()} />
  }

  return (
    <CatalogContext value={catalog}>
      <Outlet />
    </CatalogContext>
  )
}
