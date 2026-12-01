import type { ReactNode, Ref } from 'react'
import { Link } from 'react-router'

interface StepLinkProps {
  to: string
  locked: boolean
  current: boolean
  className: string
  lockedClassName: string
  linkRef?: Ref<HTMLAnchorElement>
  children: ReactNode
}

/** A link to a builder step, or a disabled stand-in while the step is locked. */
export function StepLink({ to, locked, current, className, lockedClassName, linkRef, children }: StepLinkProps) {
  if (locked) {
    return (
      <span aria-disabled="true" className={lockedClassName}>
        {children}
        <span className="sr-only"> (pick a rod first)</span>
      </span>
    )
  }
  return (
    <Link ref={linkRef} to={to} aria-current={current ? 'step' : undefined} className={className}>
      {children}
    </Link>
  )
}
