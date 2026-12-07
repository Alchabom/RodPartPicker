/** A positive integer id from a URL segment or query value, or null. */
export function parseId(raw: string | null | undefined): number | null {
  return raw && /^[1-9]\d*$/.test(raw) ? Number(raw) : null
}
