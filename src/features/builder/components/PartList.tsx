import type { CSSProperties } from 'react'
import { Badge } from '@components/ui/badge'
import { cn } from 'cn'
import { formatPrice } from '@utils/formatPrice'
import { useCatalog } from '../hooks/useCatalog'
import type { ComponentInfo, PartKind, Part } from '../types'
import { NONE, partFullName } from '../utils/format'
import { ChooseButton } from './ChooseButton'
import { PartPhotoButton } from './PartPhotoButton'

// The specs each step's rows show in columns, in the space beside the name
const ROW_SPECS: Record<PartKind, string[]> = {
  rod: ['Length', 'Line Wt', 'Action'],
  reel: ['Line Wt', 'Water'],
  line: ['Line Wt', 'Type', 'Head (gr)'],
  leader: ['Length', 'X-Size', 'Test (lb)'],
  tippet: ['X-Size', 'Material', 'Test (lb)'],
}

// Columns with no header need their unit beside the number
const UNITS: Record<string, string> = { 'Head (gr)': 'gr', 'Test (lb)': 'lb' }

function specValue(part: Part, column: string): string | undefined {
  const value = part.specs[column]
  if (!value || value === NONE) return value
  return UNITS[column] ? `${value} ${UNITS[column]}` : value
}

// Each column's label, shown above the rows (and inline on small screens)
const COLUMN_LABELS: Record<string, string> = {
  'Line Wt': 'Line weight',
  'Head (gr)': 'Head weight',
  'X-Size': 'X size',
  'Test (lb)': 'Test',
}
const columnLabel = (column: string) => COLUMN_LABELS[column] ?? column

// Every row and the header share these columns, so they line up down the list
const ROW_GRID =
  'sm:grid sm:grid-cols-[6rem_minmax(0,1.6fr)_repeat(var(--spec-cols),minmax(0,1fr))_5.5rem_6.5rem]'

interface PartListProps {
  component: ComponentInfo
  parts: Part[]
  recommended: Set<number> | undefined // lines marked Best match
  selectedId: string | undefined
  onChoose: (partId: string) => void
}

/** A column header and one row per part, each with its specs, price and Choose. */
export function PartList({ component, parts, recommended, selectedId, onChoose }: PartListProps) {
  const columns = ROW_SPECS[component.type]
  return (
    <>
      {/* The labels repeat above each group; the rows carry their own for screen readers */}
      <div
        data-testid="part-columns"
        aria-hidden
        style={{ '--spec-cols': columns.length } as CSSProperties}
        className={cn('hidden gap-3 border-b border-hairline pb-1 text-xs text-ink-3', ROW_GRID)}
      >
        <span />
        <span>Model</span>
        {columns.map((c) => (
          <span key={c}>{columnLabel(c)}</span>
        ))}
        <span className="text-right">Price</span>
        <span />
      </div>
      <ul>
        {parts.map((part) => (
          <PartRow
            key={part.id}
            component={component}
            part={part}
            columns={columns}
            best={recommended?.has(part.dbId) ?? false}
            selected={part.id === selectedId}
            onChoose={onChoose}
          />
        ))}
      </ul>
    </>
  )
}

interface PartRowProps {
  component: ComponentInfo
  part: Part
  columns: string[]
  best: boolean
  selected: boolean
  onChoose: (partId: string) => void
}

function PartRow({ component, part, columns, best, selected, onChoose }: PartRowProps) {
  const { getBrand } = useCatalog()
  const brand = getBrand(part.brandId)?.name
  const fullName = partFullName(part, getBrand)
  return (
    <li
      style={{ '--spec-cols': columns.length } as CSSProperties}
      className={cn('flex items-center gap-3 border-b border-hairline py-3 last:border-b-0', ROW_GRID)}
    >
      <PartPhotoButton src={part.imageUrl} name={fullName} label={component.label} />
      <div className="min-w-0 flex-1">
        <p className="font-medium text-ink">
          {part.name}
          {best && (
            <Badge variant="recommended" className="ml-2 align-middle">
              Best match
            </Badge>
          )}
        </p>
        <p className="text-sm text-ink-2">{brand}</p>
        {/* Small screens: the specs under the name instead of in columns */}
        <p data-testid="specs-inline" className="text-sm text-ink-2 sm:hidden">
          {columns
            .filter((c) => specValue(part, c))
            .map((c, i) => (
              <span key={c}>
                {i > 0 && ' · '}
                <span className="text-ink-3">{columnLabel(c)}</span> {specValue(part, c)}
              </span>
            ))}
        </p>
      </div>
      {columns.map((c) => (
        <p key={c} className="hidden text-sm text-ink sm:block">
          <span className="sr-only">{columnLabel(c)}: </span>
          {specValue(part, c) ?? NONE}
        </p>
      ))}
      <span className="text-right tabular-nums">{formatPrice(part.price)}</span>
      <ChooseButton selected={selected} name={fullName} onChoose={() => onChoose(part.id)} className="sm:w-full" />
    </li>
  )
}
