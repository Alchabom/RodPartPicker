import { Button } from '@components/ui/button'

/** A retailer link for a part; nothing unless the URL is https. */
export function BuyButton({ url, name }: { url: string | null; name: string }) {
  if (!url?.startsWith('https://')) return null
  return (
    <Button asChild size="sm">
      <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`Buy ${name}`}>
        Buy
      </a>
    </Button>
  )
}
