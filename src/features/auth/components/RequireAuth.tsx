import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { PageSkeleton } from '@components/shop'
import { useAuth } from '@hooks/auth'
import { loginPath } from '@utils/authPaths'

/**
 * Show `children` only to a signed-in user who has a display name.
 *
 * - Still checking the session: a page skeleton (no flash of the login page).
 * - Signed out: go to /login, coming back here afterwards.
 * - Signed in without a display name: go to /welcome first (except on
 *   /welcome itself, or it would redirect to itself forever).
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status, user } = useAuth()
  const location = useLocation()
  const here = location.pathname + location.search

  if (status === 'loading') return <PageSkeleton />
  if (status === 'anonymous') return <Navigate to={loginPath(here)} replace />
  if (user?.displayName === null && location.pathname !== '/welcome') {
    return <Navigate to={loginPath(here, '/welcome')} replace />
  }
  return children
}
