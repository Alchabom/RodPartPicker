import { useId, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { Button } from '@components/ui/button'
import { Skeleton } from '@components/ui/skeleton'
import { cn } from 'cn'
import type { CompatibleParts } from '../api/compatibility'
import type { ComponentInfo, Part } from '../types'
import { PartList } from './PartList'

export type FitStatus = 'off' | 'loading' | 'error' | 'ready'

interface PartGroupsProps {
  component: ComponentInfo
  parts: Part[]
  compatible: CompatibleParts | undefined
  status: FitStatus // 'off' when nothing else is picked to compare with
  selectedId: string | undefined
  onChoose: (partId: string) => void
}

const byPrice = (a: Part, b: Part) => (a.price ?? Infinity) - (b.price ?? Infinity)

/**
 * A step's parts, grouped by whether they fit the rest of the rig: Fits your
 * rig, then (lines) one weight up for a fast rod, then a collapsed Doesn't fit.
 * Where a part sits says whether it fits; there's no color code.
 */
export function PartGroups({ component, parts, compatible, status, selectedId, onChoose }: PartGroupsProps) {
  const [showMisfits, setShowMisfits] = useState(false)
  const misfitsId = useId()

  if (status === 'loading') {
    return (
      <div aria-busy="true" aria-label={`Loading ${component.plural.toLowerCase()}`} className="flex flex-col gap-2">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} data-testid="part-row-skeleton" className="h-20 w-full" />
        ))}
      </div>
    )
  }

  const list = (rows: Part[]) => (
    <PartList
      component={component}
      parts={rows}
      recommended={component.type === 'line' ? compatible?.recommendedLines : undefined}
      selectedId={selectedId}
      onChoose={onChoose}
    />
  )

  if (parts.length === 0) {
    return <p className="text-ink-2">We don't have any {component.plural.toLowerCase()} yet.</p>
  }

  if (status !== 'ready' || !compatible) {
    return (
      <>
        {status === 'error' && <p className="mb-3 text-sm text-ink-2">Couldn't check what fits</p>}
        {list(parts)}
      </>
    )
  }

  const notCompatible = compatible.notCompatible[component.type]
  const heavier = component.type === 'line' ? compatible.heavierLines : new Set<number>()
  const misfits = parts.filter((p) => notCompatible.has(p.dbId))
  const heavierParts = parts.filter((p) => heavier.has(p.dbId)).sort(byPrice)
  // Anything the API neither matched nor ruled out stays with the fits
  const fits = parts.filter((p) => !notCompatible.has(p.dbId) && !heavier.has(p.dbId))

  const heading = (text: string, count: number) => (
    <h2 className="mb-1 text-lg font-medium text-olive">
      {text} <span className="font-normal text-ink-3">({count})</span>
    </h2>
  )

  return (
    <div className="flex flex-col gap-8">
      {fits.length > 0 && (
        <section>
          {heading('Fits your rig', fits.length)}
          {list(fits)}
        </section>
      )}
      {heavierParts.length > 0 && (
        <section>
          {heading('One weight up, for your fast rod', heavierParts.length)}
          {list(heavierParts)}
        </section>
      )}
      {misfits.length > 0 && (
        <section>
          {/* A heading like the other groups, so heading navigation finds it */}
          <h2 className="text-lg font-medium">
            <Button
              variant="quiet"
              aria-expanded={showMisfits}
              aria-controls={misfitsId}
              onClick={() => setShowMisfits((open) => !open)}
              className="-ml-3 text-base"
            >
              Doesn't fit your rig ({misfits.length})
              <ChevronDown data-icon="inline-end" className={cn('transition-transform', showMisfits && 'rotate-180')} />
            </Button>
          </h2>
          <div id={misfitsId}>{showMisfits && list(misfits)}</div>
        </section>
      )}
    </div>
  )
}
