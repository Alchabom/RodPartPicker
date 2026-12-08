import type { LucideIcon } from 'lucide-react'
import type { PartKind, PartLabel } from '@/types/parts'

export type { PartKind }

// The brand filter's "every brand" value
export const ALL_BRANDS = 'all'

export interface Brand {
  id: string // URL slug
  name: string
}

export interface Part {
  id: string // `${component}-${dbId}`; DB ids are only unique within a table
  dbId: number
  component: PartKind
  brandId: string
  name: string
  price: number | null // USD; some catalog rows have no price yet
  purchaseUrl: string | null // https:// retailer link, when the catalog has one
  imageUrl: string | null // /parts/... photo
  specs: Record<string, string> // keys match the component's specColumns
}

export type Build = Partial<Record<PartKind, Part['id']>>

// Why a part was recommended, per component; set only by the questionnaire
export type BuildNotes = Partial<Record<PartKind, string>>

export interface RecommendedPart {
  component: PartKind
  partId: Part['id']
  reason: string
}

export interface ComponentInfo {
  type: PartKind
  label: PartLabel
  plural: string // "Rods"
  article: 'a' | 'an'
  icon: LucideIcon
  specColumns: string[] // keys into Part.specs, in display order
}

export interface Catalog {
  getBrand: (id: string | undefined) => Brand | undefined
  getPart: (id: string | undefined) => Part | undefined
  getBrandsFor: (component: PartKind) => Brand[]
  getParts: (component: PartKind, brandId: string) => Part[] // brandId may be ALL_BRANDS
}
