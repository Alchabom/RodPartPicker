import { ALL_BRANDS, type Brand } from '../types'

/** The ?brand= in the URL when it names one of `brands`, else ALL_BRANDS. */
export function brandFromSearch(searchParams: URLSearchParams, brands: Brand[]): string {
  const id = searchParams.get('brand')
  return brands.find((b) => b.id === id)?.id ?? ALL_BRANDS
}
