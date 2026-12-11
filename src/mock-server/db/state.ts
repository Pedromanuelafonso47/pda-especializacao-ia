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
  /** Short profile text; absent on records created before it existed. */
  bio?: string
}

export type SessionRecord = { token: string; userId: string; expiresAt: string }

/** Bumped when the stored shape changes: older persisted state is discarded. */
export const MOCK_SCHEMA_VERSION = 7

/** The receipt is a snapshot: later catalog changes never alter it. */
export type ReceiptRecord = {
  items: Array<{
    nftId: string
    editionId: string
    name: string
    editionName: string
    quantity: number
    unitPrice: string
    lineTotal: string
  }>
  subtotal: string
  discount: string
  networkFee: string
  total: string
  couponCode: string | null
  network: 'ethereum' | 'polygon' | 'base'
  walletAddress: string
  txHash: string
  explorerUrl: string
}

export type OrderRecord = {
  id: string
  owner: string
  status: 'pending' | 'confirmed' | 'rejected'
  version: number
  /** Set only when confirmed. */
  receipt: ReceiptRecord | null
  /** What the receipt will say if the payment is confirmed. */
  pendingReceipt: ReceiptRecord
  rejectionReason: string | null
  /** When the simulated payment settles (epoch ms) and how. */
  settleAt: number
  outcome: 'confirmed' | 'rejected'
  settleReason: string | null
  purchased: Array<{ lineId: string; nftId: string; editionId: string; quantity: number }>
  createdAt: string
}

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
  /** Quotes issued by POST /quotes, remembered so an order can be checked against them. */
  quotes: Record<string, { owner: string; fingerprint: string; version: number }>
  /** Orders by id. A pending order carries the receipt it will have once confirmed. */
  orders: Record<string, OrderRecord>
  /** Idempotency keys: one attempt, one order. */
  orderKeys: Record<string, { owner: string; fingerprint: string; orderId: string }>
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
