/** A copy of `params` without `key`, for clearing a one-shot intent like ?save=1. */
export function withoutParam(params: URLSearchParams, key: string): URLSearchParams {
  const next = new URLSearchParams(params)
  next.delete(key)
  return next
}
