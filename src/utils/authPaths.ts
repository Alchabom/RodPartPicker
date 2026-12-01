/** /login (or /welcome) that returns to `next` afterwards. */
export function loginPath(next: string, page: '/login' | '/welcome' = '/login'): string {
  return `${page}?next=${encodeURIComponent(next)}`
}
