import { toBuildQuery } from '../api/compatibility'
import { buildPartIds } from '../utils/partIds'
import { useBuild } from './useBuild'
import { useCatalog } from './useCatalog'

// The current build as a compatibility query string. Ids the catalog no longer
// has are left out, so an old saved build can't send one.
export function useBuildQuery() {
  const { build } = useBuild()
  const { getPart } = useCatalog()
  const ids = buildPartIds(build, getPart)
  return { query: toBuildQuery(ids), selectedCount: Object.keys(ids).length }
}
