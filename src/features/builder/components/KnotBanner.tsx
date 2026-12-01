import { WindKnot } from './WindKnot'

/** The rig's fit problems: a length of line with a wind knot in it, beside what needs untying. */
export function KnotBanner({ messages }: { messages: string[] }) {
  return (
    <div role="alert" className="mt-4 flex gap-4 rounded-md border border-hairline bg-stone-card py-3 pr-4 pl-3">
      <div aria-hidden="true" className="flex w-4 shrink-0 flex-col items-center">
        <span className="w-[1.5px] flex-1 bg-belly" />
        <WindKnot />
        <span className="w-[1.5px] flex-1 bg-belly" />
      </div>
      <div className="py-0.5">
        <p className="text-sm font-medium text-ink">
          {messages.length === 1 ? 'One knot to untie:' : `${messages.length} knots to untie:`}
        </p>
        <ul className="mt-1 list-disc space-y-1 pl-4 text-sm text-ink">
          {messages.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      </div>
    </div>
  )
}
