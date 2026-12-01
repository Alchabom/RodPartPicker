import { useQuery } from '@tanstack/react-query'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { NotFound } from '@components/NotFound'
import { Button } from '@components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@components/ui/table'
import { ApiError } from '@/lib/api'
import { publishedKeys } from '@/lib/publishedKeys'
import { formatApiDate } from '@utils/formatApiDate'
import { formatPrice } from '@utils/formatPrice'
import { getPublished } from '@/lib/published'
import { PART_KINDS, PART_LABELS } from '@/types/parts'
import { parseId } from '@utils/parseId'
import { BuyButton, ErrorRetry, Loading, PageHeader, PartImage, ShareButton } from '@components/shop'
import { Skeleton } from '@components/ui/skeleton'

// The page's shape (title, byline, rod and reel images, parts table) while it loads
function PublishedBuildSkeleton() {
  return (
    <Loading label="Loading build" className="mx-auto w-full max-w-5xl px-4 py-10">
      <Skeleton className="h-9 w-72 max-w-full" />
      <Skeleton className="mt-2 h-6 w-56" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Skeleton className="aspect-[4/3] w-full" />
        <Skeleton className="aspect-[4/3] w-full" />
      </div>
      <div className="mt-8">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex h-12 items-center gap-6 border-b border-hairline">
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-5 w-56" />
            <Skeleton className="ml-auto h-5 w-16" />
          </div>
        ))}
      </div>
    </Loading>
  )
}

const notFound = <NotFound message="Build not found" backTo="/rack" backLabel="Community Rack" />

export function PublishedBuildPage() {
  const { id: rawId } = useParams()
  const navigate = useNavigate()
  const from = (useLocation().state as { from?: unknown } | null)?.from
  // Opened from the Rack list: go back to it in history, keeping its filters
  // and scroll. Opened any other way (home, a shared link): link to the Rack
  const back =
    typeof from === 'string' && /^\/rack(\?|$)/.test(from)
      ? { to: from, label: 'Community Rack', onClick: () => navigate(-1) }
      : { to: '/rack', label: 'Community Rack' }
  const parsedId = parseId(rawId)
  const id = parsedId ?? 0
  const { data, error, isFetching, refetch } = useQuery({
    queryKey: publishedKeys.detail(id),
    queryFn: ({ signal }) => getPublished(id, signal),
    enabled: parsedId !== null,
  })

  if (parsedId === null || (error instanceof ApiError && error.status === 404)) return notFound

  if (!data && (!error || isFetching)) {
    return <PublishedBuildSkeleton />
  }

  if (!data) {
    return (
      <ErrorRetry error={error} onRetry={() => refetch()} />
    )
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10">
      <PageHeader
        back={back}
        title={data.title}
        description={`by ${data.author} · ${formatApiDate(data.publishedAt)}`}
        actions={
          <>
            <Button asChild>
              <Link to={`/builder?copy=${id}`}>Open in Builder</Link>
            </Button>
            <ShareButton path={`/rack/${data.id}`} title={data.title} size="md" />
          </>
        }
      />

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {(['rod', 'reel'] as const).map((slot) => {
          const part = data.parts[slot]
          const label = PART_LABELS[slot]
          return (
            <PartImage
              key={slot}
              src={part?.imageUrl ?? null}
              alt={part ? `${part.brand} ${part.name}` : label}
              label={label}
              className="aspect-[4/3] w-full"
            />
          )
        })}
      </div>

      <Table className="mt-8">
        <TableHeader>
          <TableRow>
            <TableHead>Component</TableHead>
            <TableHead>Part</TableHead>
            <TableHead className="text-right">Price</TableHead>
            <TableHead>
              <span className="sr-only">Buy</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {PART_KINDS.map((kind) => {
            const part = data.parts[kind]
            return (
              <TableRow key={kind}>
                <TableCell className="font-medium">{PART_LABELS[kind]}</TableCell>
                {part ? (
                  <>
                    <TableCell>
                      {part.brand} {part.name}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{formatPrice(part.price)}</TableCell>
                    <TableCell>
                      <BuyButton url={part.purchaseUrl} name={`${part.brand} ${part.name}`} />
                    </TableCell>
                  </>
                ) : (
                  <TableCell colSpan={3} className="text-muted-foreground">
                    No longer available
                  </TableCell>
                )}
              </TableRow>
            )
          })}
          <TableRow>
            <TableCell colSpan={2} className="font-semibold">
              Total
            </TableCell>
            <TableCell className="text-right font-semibold tabular-nums">{formatPrice(data.totalPrice)}</TableCell>
            <TableCell />
          </TableRow>
        </TableBody>
      </Table>

      <p className="mt-8 whitespace-pre-line">{data.writeup}</p>
    </main>
  )
}
