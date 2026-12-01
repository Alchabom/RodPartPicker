import { Button } from '@components/ui/button'
import { cn } from 'cn'
import { errorMessage } from '@utils/errorMessage'

interface ErrorRetryProps {
  error: unknown
  onRetry: () => void
  title?: string
}

/** A failed load: what went wrong and a Try again button. */
export function ErrorRetry({ error, onRetry, title }: ErrorRetryProps) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-16 text-center">
      {title && <h1 className="text-[28px] font-medium text-olive">{title}</h1>}
      <p className={cn('text-muted-foreground', title && 'mt-2')}>{errorMessage(error)}</p>
      <Button className="mt-6" onClick={onRetry}>
        Try again
      </Button>
    </div>
  )
}
