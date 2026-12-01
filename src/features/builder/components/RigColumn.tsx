import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Check, X } from 'lucide-react'
import { Button } from '@components/ui/button'
import { cn } from 'cn'
import { formatPrice } from '@utils/formatPrice'
import { COMPONENTS, COMPONENT_INFO } from '../utils/components'
import { useBuild } from '../hooks/useBuild'
import { useBuildCheck } from '../hooks/useBuildCheck'
import { useCatalog } from '../hooks/useCatalog'
import type { PartKind } from '../types'
import { NONE, partFullName, rigTotal } from '../utils/format'
import { isStepLocked, nextAction, type NextAction } from '../utils/steps'
import { StepLink } from './StepLink'

/** What the rail and the strip both need about the rig. */
interface RigView {
  current: PartKind
  basePath: string
  hasRod: boolean
  fullName: (type: PartKind) => string | undefined
}

/**
 * The left column on every step: your rig in rig order (each part links to its
 * step and can be removed), Next, and Review rig with the total. On small
 * screens it folds into a row of step links and a Next bar along the bottom.
 */
export function RigColumn({ current }: { current: PartKind }) {
  const { build, basePath } = useBuild()
  const { getPart, getBrand } = useCatalog()
  const navigate = useNavigate()

  const view: RigView = {
    current,
    basePath,
    hasRod: getPart(build.rod) !== undefined,
    fullName: (type) => {
      const part = getPart(build[type])
      return part ? partFullName(part, getBrand) : undefined
    },
  }
  const next = nextAction(build, current, getPart)
  const goNext = () => next && navigate(next.target === 'summary' ? basePath : `${basePath}/${next.target}`)

  return (
    <>
      <RigRail view={view} next={next} goNext={goNext} total={rigTotal(build, getPart)} />
      <RigStrip view={view} />
      {next && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-hairline bg-stone-page/95 px-4 py-3 lg:hidden">
          <Button className="w-full" onClick={goNext}>
            {next.label}
          </Button>
        </div>
      )}
    </>
  )
}

/** Large screens: the rig down the column, with Remove, Next and the total. */
function RigRail({
  view,
  next,
  goNext,
  total,
}: {
  view: RigView
  next: NextAction | null
  goNext: () => void
  total: number
}) {
  const { current, basePath, hasRod, fullName } = view
  const { build, removePart } = useBuild()
  const { flags } = useBuildCheck()
  const links = useRef<Partial<Record<PartKind, HTMLAnchorElement | null>>>({})

  // Announce a pick on this step, but not what was already there on arrival
  // (derived during render when the pick changes, no effect)
  const [announcement, setAnnouncement] = useState('')
  const picked = build[current]
  const [seen, setSeen] = useState(picked)
  if (seen !== picked) {
    setSeen(picked)
    const label = COMPONENT_INFO[current].label
    const pickedName = fullName(current)
    setAnnouncement(pickedName ? `${label}: ${pickedName}` : `${label} removed`)
  }

  const remove = (type: PartKind) => {
    removePart(type)
    links.current[type]?.focus()
  }

  return (
    <div className="hidden lg:block">
      <nav aria-label="Your rig" className="rounded-lg border border-hairline bg-stone-card p-2">
        <p className="mb-1 px-2 text-sm text-ink-2">Your rig</p>
        <ol className="flex flex-col">
          {COMPONENTS.map(({ type, label }) => {
            const name = fullName(type)
            const flagged = Boolean(flags.byPart[type])
            return (
              <li key={type} className="flex items-center gap-1">
                <StepLink
                  to={`${basePath}/${type}`}
                  locked={isStepLocked(type, hasRod)}
                  current={type === current}
                  linkRef={(el) => {
                    links.current[type] = el
                  }}
                  className={cn(
                    'min-w-0 flex-1 rounded-md border-l-2 px-2 py-1.5 hover:bg-stone-raised focus-visible:outline-2 focus-visible:outline-ring',
                    type === current ? 'border-belly bg-stone-raised' : 'border-transparent',
                    flagged && 'border-negative',
                  )}
                  lockedClassName="min-w-0 flex-1 border-l-2 border-transparent px-2 py-1.5 opacity-50"
                >
                  <span className={cn('text-xs', type === current ? 'font-medium text-ink' : 'text-ink-2')}>{label}</span>
                  {/* Long names are cut off in the narrow column; hovering shows the whole name */}
                  <span title={name} className={cn('block truncate text-sm', name ? 'text-ink' : 'text-ink-3')}>
                    {name ?? NONE}
                    {flagged && <span className="ml-1 text-negative">(doesn't fit)</span>}
                  </span>
                </StepLink>
                {name && (
                  <Button size="icon-sm" variant="quiet" aria-label={`Remove ${label.toLowerCase()}`} onClick={() => remove(type)}>
                    <X />
                  </Button>
                )}
              </li>
            )
          })}
        </ol>

        {/* Empty, same height, until the step has a part, so nothing shifts when Next appears */}
        {next ? (
          <Button className="mt-3 w-full" onClick={goNext}>
            {next.label}
          </Button>
        ) : (
          <div aria-hidden className="mt-3 h-9" />
        )}
        {next?.target === 'summary' ? (
          // Next already goes to the summary, so just show the total
          <p className="mt-2 flex justify-between px-2 py-1.5 text-sm text-ink-2">
            <span>Total</span>
            <span className="tabular-nums">{formatPrice(total)}</span>
          </p>
        ) : (
          <Link
            to={basePath}
            className="mt-2 flex justify-between rounded-md px-2 py-1.5 text-sm text-ink-2 underline-offset-4 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-ring"
          >
            <span>Review rig</span>
            <span className="tabular-nums">{formatPrice(total)}</span>
          </Link>
        )}
        <p role="status" className="sr-only">
          {announcement}
        </p>
      </nav>
    </div>
  )
}

/** Small screens: one row of step links. */
function RigStrip({ view }: { view: RigView }) {
  const { current, basePath, hasRod, fullName } = view
  return (
    <nav aria-label="Your rig" className="lg:hidden">
      <ol className="flex gap-1 overflow-x-auto text-sm">
        {COMPONENTS.map(({ type, label }) => {
          const filled = Boolean(fullName(type))
          return (
            <li key={type}>
              <StepLink
                to={`${basePath}/${type}`}
                locked={isStepLocked(type, hasRod)}
                current={type === current}
                className={cn(
                  'flex items-center gap-1 rounded-md px-2 py-1 whitespace-nowrap underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring',
                  type === current ? 'font-medium text-ink underline' : 'text-ink-2',
                )}
                lockedClassName="flex items-center gap-1 px-2 py-1 whitespace-nowrap text-ink-2 opacity-50"
              >
                {filled && <Check aria-hidden className="size-3.5" />}
                {label}
                {filled && <span className="sr-only"> (picked)</span>}
              </StepLink>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
