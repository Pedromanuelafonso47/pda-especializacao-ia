import type { ImageRef } from '@/contracts/http'
import type { NftCategory } from '@/contracts/catalog'

/**
 * The simulated backend's own model. Plain strings/numbers (JSON-safe for
 * persistence); responses are shaped and validated through the contracts.
 */
export type CreatorRecord = { id: string; name: string; avatar: ImageRef }

export type EditionRecord = {
  id: string
  name: string
  price: string
  supply: number
  available: number
  maxPerOrder: number
}

export type NftRecord = {
  id: string
  name: string
  description: string
  category: NftCategory
  creatorId: string
  image: ImageRef
  gallery: Array<ImageRef>
  tags: Array<string>
  mintedAt: string
  featuredRank: number | null
  editions: Array<EditionRecord>
  /** Bumped on every price/availability change; carried by nft.updated. */
  version: number
}

export type UserRecord = {
  id: string
  name: string
  email: string
  avatar: ImageRef | null
}

export type SessionRecord = { token: string; userId: string; expiresAt: string }

/** Bumped when the stored shape changes: older persisted state is discarded. */
export const MOCK_SCHEMA_VERSION = 5

export type MockState = {
  schemaVersion: typeof MOCK_SCHEMA_VERSION
  scenarioId: string
  creators: Record<string, CreatorRecord>
  nfts: Record<string, NftRecord>
  users: Record<string, UserRecord>
  /** Password hashes, kept apart from user records so they never reach a response. */
  credentials: Record<string, { salt: string; hash: string }>
  /** NFT ids per collector, most recently added first. */
  favorites: Record<string, Array<string>>
  /** Wallets per collector (at most two). */
  wallets: Record<
    string,
    Array<{
      id: string
      label: string
      address: string
      network: 'ethereum' | 'polygon' | 'base'
      role: 'primary' | 'secondary'
      connection: 'connected' | 'disconnected'
    }>
  >
  /** Carts keyed by owner (see resources/cart/service.ts). */
  carts: Record<
    string,
    {
      lines: Array<{
        id: string
        nftId: string
        editionId: string
        quantity: number
        priceSeen: string
      }>
      couponCode: string | null
    }
  >
  sessions: Record<string, SessionRecord>
  /** How many times each scenario fault fired (persisted so refresh keeps determinism). */
  faultUses: Record<string, number>
  eventSeq: number
}
