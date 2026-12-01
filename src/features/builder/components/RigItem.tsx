import { Link } from 'react-router'
import { BuyButton, FlyHook, PartImage } from '@components/shop'
import { cn } from 'cn'
import { formatPrice } from '@utils/formatPrice'
import { useCatalog } from '../hooks/useCatalog'
import type { ComponentInfo, Part } from '../types'
import { partFullName } from '../utils/format'
import { WindKnot } from './WindKnot'

interface RigItemProps {
  component: ComponentInfo
  part: Part | undefined
  last: boolean // the tippet, where the line ends in a hook
  flagged: string[] | undefined // why the part no longer fits
  note: string | undefined // why the questionnaire picked it
  step: string // the part's builder step
}

/** One part on the rig summary's line: a guide ring (or a knot) and the part, or a Choose link. */
export function RigItem({ component, part, last, flagged, note, step }: RigItemProps) {
  const { getBrand } = useCatalog()
  const label = component.label.toLowerCase()
  return (
    <li className="relative pb-6 pl-10 last:pb-0">
      {!last ? (
        <span aria-hidden="true" className="absolute top-3 -bottom-3 left-2 w-[3px] -translate-x-1/2 bg-belly" />
      ) : (
        // Past the tippet the line thins to a tippet and ends in a hook
        <>
          <span aria-hidden="true" className="absolute top-3 -bottom-5 left-2 w-[1.5px] -translate-x-1/2 bg-belly" />
          <span data-testid="rig-hook" className="absolute top-[calc(100%+15px)] left-[3px]">
            <FlyHook />
          </span>
        </>
      )}
      {flagged ? (
        // A wind knot in the line where the part doesn't fit, as in the banner
        <span data-testid="knot" className="absolute top-0 left-0 bg-stone-page">
          <WindKnot />
        </span>
      ) : (
        <span
          aria-hidden="true"
          className={cn(
            'absolute top-1.5 left-0.5 size-3 rounded-full border-[1.5px] bg-stone-page',
            part ? 'border-dorsal-band' : 'border-dashed border-ink-3',
          )}
        />
      )}
      {part ? (
        <div className="flex gap-4">
          <PartImage src={part.imageUrl} alt="" label={component.label} className="h-14 w-24 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-xs text-ink-3">{component.label}</p>
            <p className="font-medium text-ink">{partFullName(part, getBrand)}</p>
            <p className="text-sm text-ink-2">
              {note ?? component.specColumns.slice(0, 2).map((c) => part.specs[c]).filter(Boolean).join(' · ')}
            </p>
            {flagged?.map((message) => (
              <p key={message} className="mt-1 text-sm text-negative">
                {message}
              </p>
            ))}
            {flagged && (
              <Link to={step} className="mt-1 inline-block text-sm font-medium text-ink underline underline-offset-4">
                Find {component.article} {label} that fits
              </Link>
            )}
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1 text-sm">
            <span className="tabular-nums">{formatPrice(part.price)}</span>
            <div className="flex items-center gap-3">
              <BuyButton url={part.purchaseUrl} name={partFullName(part, getBrand)} />
              <Link to={step} aria-label={`Change ${label}`} className="text-ink-2 underline underline-offset-4">
                Change
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex items-baseline justify-between gap-4">
          <p className="text-ink-2">{component.label}</p>
          <Link to={step} className="text-sm font-medium text-ink underline underline-offset-4">
            Choose {component.article} {label}
          </Link>
        </div>
      )}
    </li>
  )
}
