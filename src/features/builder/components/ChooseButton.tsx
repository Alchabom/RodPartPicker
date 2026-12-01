import { Check } from 'lucide-react'
import { Button } from '@components/ui/button'
import { cn } from 'cn'

interface ChooseButtonProps {
  selected: boolean
  name: string // what's being chosen, for the accessible label
  onChoose: () => void
  className?: string
}

/** Choose on a part row, or Selected once it's in the build. */
export function ChooseButton({ selected, name, onChoose, className }: ChooseButtonProps) {
  if (selected) {
    return (
      // aria-disabled, not disabled, so keyboard focus stays here after choosing
      <Button size="sm" variant="secondary" aria-disabled="true" className={cn('cursor-default opacity-70', className)}>
        <Check data-icon="inline-start" /> Selected
      </Button>
    )
  }
  return (
    <Button size="sm" variant="secondary" aria-label={`Choose ${name}`} onClick={onChoose} className={className}>
      Choose
    </Button>
  )
}
