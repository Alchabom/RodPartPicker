import { formatPrice } from '@utils/formatPrice'
import { cn } from 'cn'

export function PriceTag({ price, className }: { price: number | null; className?: string }) {
  return <span className={cn('tabular-nums', className)}>{formatPrice(price)}</span>
}
