import { EthAmount, type EthDecimal } from '@/shared/kernel'
import type { MockState, NftRecord } from '../../db/state'
import { couponDefinition, readCart, type CartOwnerKey } from '../cart/service'

/** Flat simulated network fee per order, charged once when the cart is not empty. */
export const NETWORK_FEE: EthDecimal = EthAmount.parse('0.0021')
/** A quote is a price promise for a short time. */
export const QUOTE_TTL_MS = 5 * 60 * 1000

export type QuoteIssueKind = 'price-changed' | 'insufficient-stock' | 'sold-out' | 'coupon-expired'

export type QuoteLine = {
  lineId: string
  nftId: string
  editionId: string
  quantity: number
  unitPrice: EthDecimal
  lineTotal: EthDecimal
  available: number
}

export type Quote = {
  id: string
  version: number
  lines: QuoteLine[]
  subtotal: EthDecimal
  discount: EthDecimal
  networkFee: EthDecimal
  total: EthDecimal
  couponCode: string | null
  issues: Array<{ lineId: string; kind: QuoteIssueKind }>
  expiresAt: string
}

function findEdition(nft: NftRecord, editionId: string) {
  return nft.editions.find((edition) => edition.id === editionId)
}

/**
 * Prices the cart as it is now. Nothing is stored: the quote is recomputed from
 * the live catalog, and `version` changes whenever any priced NFT changes.
 */
export function buildQuote(state: Readonly<MockState>, key: CartOwnerKey, now: number): Quote {
  const cart = readCart(state, key)
  const issues: Quote['issues'] = []
  const lines: QuoteLine[] = []
  let version = 0

  for (const line of cart.lines) {
    const nft = state.nfts[line.nftId]
    const edition = nft && findEdition(nft, line.editionId)
    if (!nft || !edition) continue
    version += nft.version
    lines.push({
      lineId: line.id,
      nftId: nft.id,
      editionId: edition.id,
      quantity: line.quantity,
      unitPrice: EthAmount.parse(edition.price),
      lineTotal: EthAmount.mul(EthAmount.parse(edition.price), line.quantity),
      available: edition.available,
    })
    if (edition.price !== line.priceSeen) issues.push({ lineId: line.id, kind: 'price-changed' })
    if (edition.available === 0) issues.push({ lineId: line.id, kind: 'sold-out' })
    else if (line.quantity > edition.available)
      issues.push({ lineId: line.id, kind: 'insufficient-stock' })
  }

  const subtotal = EthAmount.add(...lines.map((line) => line.lineTotal), EthAmount.zero)
  const coupon = cart.couponCode ? couponDefinition(cart.couponCode) : undefined
  const discount = coupon ? EthAmount.percent(subtotal, coupon.basisPoints) : EthAmount.zero
  const networkFee = lines.length > 0 ? NETWORK_FEE : EthAmount.zero
  const total = EthAmount.add(EthAmount.sub(subtotal, discount), networkFee)

  return {
    id: `quote-${crypto.randomUUID()}`,
    version: version + (coupon ? 1 : 0),
    lines,
    subtotal,
    discount,
    networkFee,
    total,
    couponCode: coupon?.code ?? null,
    issues,
    expiresAt: new Date(now + QUOTE_TTL_MS).toISOString(),
  }
}

/** What the quote priced: lines, prices, coupon and total. Any change here makes the quote stale. */
export function fingerprintQuote(quote: Quote): string {
  return JSON.stringify({
    lines: quote.lines.map((line) => [
      line.lineId,
      line.nftId,
      line.editionId,
      line.quantity,
      line.unitPrice,
    ]),
    total: quote.total,
    coupon: quote.couponCode,
  })
}

/** Keeps the quotes the API has issued, so an order can be checked against the one the collector saw. */
const QUOTE_MEMORY = 25

export function rememberQuote(draft: MockState, owner: CartOwnerKey, quote: Quote): void {
  draft.quotes[quote.id] = { owner, fingerprint: fingerprintQuote(quote), version: quote.version }
  const ids = Object.keys(draft.quotes)
  for (const id of ids.slice(0, Math.max(0, ids.length - QUOTE_MEMORY))) delete draft.quotes[id]
}
