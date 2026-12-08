import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { compatibilityKeys, fetchCompatibleParts } from '../api/compatibility'
import { PART_KINDS } from '@/types/parts'
import { COMPONENT_INFO } from '../utils/components'
import { useBuild } from '../hooks/useBuild'
import { useBuildQuery } from '../hooks/useBuildQuery'
import { useCatalog } from '../hooks/useCatalog'
import { useChoose } from '../hooks/useChoose'
import type { PartKind } from '../types'
import { brandFromSearch } from '../utils/brandFilter'
import { partFullName } from '../utils/format'
import { PartGroups, type FitStatus } from './PartGroups'
import { StepLayout } from './StepLayout'

// What each step is checked against, named in its context line
const MATCHED_TO: Record<Exclude<PartKind, 'rod'>, PartKind[]> = {
  reel: ['rod'],
  line: ['rod', 'reel'],
  leader: ['rod'],
  tippet: ['leader'],
}

/** One step of the guided builder, for any part but the rod. */
export function PartStep({ type }: { type: Exclude<PartKind, 'rod'> }) {
  const component = COMPONENT_INFO[type]
  const { build } = useBuild()
  const { getBrand, getBrandsFor, getPart, getParts } = useCatalog()
  const choose = useChoose(type)
  const [searchParams] = useSearchParams()
  const { query } = useBuildQuery()

  const brands = getBrandsFor(type)
  const brand = brandFromSearch(searchParams, brands)
  const parts = getParts(type, brand)

  // Fit compares this step with the rest of the rig, so it needs another part
  const comparable = PART_KINDS.some((kind) => kind !== type && getPart(build[kind]))
  const { data, error, isPending } = useQuery({
    queryKey: compatibilityKeys.parts(query),
    queryFn: ({ signal }) => fetchCompatibleParts(query, signal),
    enabled: comparable,
    meta: { errorMessage: 'Could not load compatible parts' },
  })
  const status: FitStatus = !comparable ? 'off' : data ? 'ready' : error ? 'error' : isPending ? 'loading' : 'off'

  const matchedTo = MATCHED_TO[type]
    .map((t) => {
      const part = getPart(build[t])
      if (!part) return null
      const name = partFullName(part, getBrand)
      return t === 'rod' ? `${name} · ${part.specs['Line Wt']}` : name
    })
    .filter(Boolean)

  return (
    <StepLayout
      current={type}
      title={`Choose ${component.article} ${component.label.toLowerCase()}`}
      subtitle={matchedTo.length > 0 && <p className="mt-1 text-ink-2">Matched to your {matchedTo.join(' and ')}</p>}
      brands={brands}
      brand={brand}
    >
      <PartGroups
        component={component}
        parts={parts}
        compatible={data}
        status={status}
        selectedId={build[type]}
        onChoose={choose}
      />
    </StepLayout>
  )
}
