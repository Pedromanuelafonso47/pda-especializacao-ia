import type { MockState, NftRecord } from '../../db/state'

/** A cart belongs to one collector (by user id) or to one visitor (by guest token). */
export type CartOwnerKey = string
export const userKey = (userId: string): CartOwnerKey => `user:${userId}`
export const guestKey = (token: string): CartOwnerKey => `guest:${token}`

/** `priceSeen` is the unit price when the line was added: a later difference is reported as a price change. */
export type CartLineRecord = {
  id: string
  nftId: string
  editionId: string
  quantity: number
  priceSeen: string
}
export type CartRecord = { lines: CartLineRecord[]; couponCode: string | null }

export type CouponDefinition = { code: string; status: 'active' | 'expired'; basisPoints: number }

/** Simulated promotion codes. Unknown codes are invalid; known expired ones are reported as such. */
const COUPONS: ReadonlyArray<CouponDefinition> = [
  { code: 'WELCOME10', status: 'active', basisPoints: 1_000 },
  { code: 'EXPIRED20', status: 'expired', basisPoints: 2_000 },
]

export function couponDefinition(code: string): CouponDefinition | undefined {
  const wanted = code.trim().toUpperCase()
  return COUPONS.find((coupon) => coupon.code === wanted)
}

export type CartResult =
  { ok: true } | { ok: false; reason: 'not-found' | 'availability' | 'invalid' | 'expired' }

const EMPTY: CartRecord = { lines: [], couponCode: null }

export function readCart(state: Readonly<MockState>, key: CartOwnerKey): CartRecord {
  return state.carts[key] ?? EMPTY
}

function ensureCart(draft: MockState, key: CartOwnerKey): CartRecord {
  return (draft.carts[key] ??= { lines: [], couponCode: null })
}

/** The most one collector may buy of an edition right now. */
export function purchaseLimit(state: Readonly<MockState>, nftId: string, editionId: string) {
  const edition = state.nfts[nftId]?.editions.find((candidate) => candidate.id === editionId)
  if (!edition) return null
  return Math.min(edition.available, edition.maxPerOrder)
}

function isInteger(value: number) {
  return Number.isSafeInteger(value) && value >= 1
}

export function addLine(
  draft: MockState,
  key: CartOwnerKey,
  input: { nftId: string; editionId: string; quantity: number },
): CartResult {
  if (!isInteger(input.quantity)) return { ok: false, reason: 'invalid' }
  const limit = purchaseLimit(draft, input.nftId, input.editionId)
  if (limit === null) return { ok: false, reason: 'not-found' }

  const cart = ensureCart(draft, key)
  const existing = cart.lines.find(
    (line) => line.nftId === input.nftId && line.editionId === input.editionId,
  )
  const wanted = (existing?.quantity ?? 0) + input.quantity
  if (wanted > limit) return { ok: false, reason: 'availability' }

  if (existing) existing.quantity = wanted
  else {
    const edition = draft.nfts[input.nftId]!.editions.find(
      (candidate) => candidate.id === input.editionId,
    )!
    cart.lines.push({
      id: `line-${crypto.randomUUID().slice(0, 8)}`,
      nftId: input.nftId,
      editionId: input.editionId,
      quantity: input.quantity,
      priceSeen: edition.price,
    })
  }
  return { ok: true }
}

export function setQuantity(
  draft: MockState,
  key: CartOwnerKey,
  lineId: string,
  quantity: number,
): CartResult {
  if (!isInteger(quantity)) return { ok: false, reason: 'invalid' }
  const line = ensureCart(draft, key).lines.find((candidate) => candidate.id === lineId)
  if (!line) return { ok: false, reason: 'not-found' }
  const limit = purchaseLimit(draft, line.nftId, line.editionId) ?? 0
  if (quantity > limit) return { ok: false, reason: 'availability' }
  line.quantity = quantity
  return { ok: true }
}

export function removeLine(draft: MockState, key: CartOwnerKey, lineId: string): void {
  const cart = draft.carts[key]
  if (cart) cart.lines = cart.lines.filter((line) => line.id !== lineId)
}

export function setCoupon(draft: MockState, key: CartOwnerKey, code: string): CartResult {
  const coupon = couponDefinition(code)
  if (!coupon) return { ok: false, reason: 'invalid' }
  if (coupon.status === 'expired') return { ok: false, reason: 'expired' }
  ensureCart(draft, key).couponCode = coupon.code
  return { ok: true }
}

export function clearCoupon(draft: MockState, key: CartOwnerKey): void {
  const cart = draft.carts[key]
  if (cart) cart.couponCode = null
}

/** Sign-in: the visitor's lines join the collector's cart, capped at the purchase limit. */
export function mergeGuestCart(draft: MockState, guestToken: string, userId: string): void {
  const guest = guestKey(guestToken)
  const guestCart = draft.carts[guest]
  if (!guestCart) return
  for (const line of guestCart.lines) {
    const limit = purchaseLimit(draft, line.nftId, line.editionId)
    if (limit === null || limit < 1) continue
    const target = ensureCart(draft, userKey(userId))
    const existing = target.lines.find(
      (candidate) => candidate.nftId === line.nftId && candidate.editionId === line.editionId,
    )
    if (existing) existing.quantity = Math.min(existing.quantity + line.quantity, limit)
    else
      target.lines.push({
        ...line,
        id: `line-${crypto.randomUUID().slice(0, 8)}`,
        quantity: Math.min(line.quantity, limit),
      })
  }
  delete draft.carts[guest]
}

export type { NftRecord }

export type CartView = {
  lines: Array<{
    lineId: string
    nftId: string
    nftName: string
    image: NftRecord['image']
    editionId: string
    editionName: string
    quantity: number
    unitPrice: string
    purchaseLimit: number
  }>
  couponCode: string | null
}

/** What the API returns for a cart: lines carry what the screen needs to show them. */
export function cartView(state: Readonly<MockState>, key: CartOwnerKey): CartView {
  const cart = readCart(state, key)
  const lines: CartView['lines'] = []
  for (const line of cart.lines) {
    const nft = state.nfts[line.nftId]
    const edition = nft?.editions.find((candidate) => candidate.id === line.editionId)
    if (!nft || !edition) continue
    lines.push({
      lineId: line.id,
      nftId: nft.id,
      nftName: nft.name,
      image: nft.image,
      editionId: edition.id,
      editionName: edition.name,
      quantity: line.quantity,
      unitPrice: edition.price,
      purchaseLimit: Math.min(edition.available, edition.maxPerOrder),
    })
  }
  return { lines, couponCode: cart.couponCode }
}
