import type { MockState, OrderRecord, ReceiptRecord } from '../../db/state'
import { readCart, userKey } from '../cart/service'
import { updateEditions } from '../catalog/service'
import { buildQuote, fingerprintQuote, type Quote } from '../pricing/service'
import { listWallets } from '../wallets/service'

export type Settlement = { delayMs: number; outcome: 'confirmed' | 'rejected'; reason?: string }

export type PlaceInput = {
  quoteId: string
  quoteVersion: number
  walletId: string
  network: 'ethereum' | 'polygon' | 'base'
  collector: { name: string; email: string }
}

export type PlaceResult =
  | { ok: true; created: boolean; order: OrderRecord }
  | { ok: false; reason: 'idempotency' | 'empty' | 'wallet' | 'availability' | 'quote-stale' }

/** One attempt, one order: the same key and content return the same order; other content is a conflict. */
export function placeOrder(
  draft: MockState,
  args: { userId: string; key: string; input: PlaceInput; now: number; settlement: Settlement },
): PlaceResult {
  const { userId, key, input, now, settlement } = args
  const fingerprint = JSON.stringify([
    input.quoteId,
    input.quoteVersion,
    input.walletId,
    input.network,
    input.collector.name,
    input.collector.email,
  ])

  const known = draft.orderKeys[key]
  if (known) {
    if (known.owner !== userId || known.fingerprint !== fingerprint)
      return { ok: false, reason: 'idempotency' }
    return { ok: true, created: false, order: draft.orders[known.orderId]! }
  }

  const cart = readCart(draft, userKey(userId))
  if (cart.lines.length === 0) return { ok: false, reason: 'empty' }

  const wallet = listWallets(draft, userId).find((candidate) => candidate.id === input.walletId)
  if (!wallet || wallet.connection !== 'connected' || wallet.network !== input.network)
    return { ok: false, reason: 'wallet' }

  const current = buildQuote(draft, userKey(userId), now)
  if (
    current.issues.some((issue) => issue.kind === 'sold-out' || issue.kind === 'insufficient-stock')
  )
    return { ok: false, reason: 'availability' }

  const stored = draft.quotes[input.quoteId]
  const stale =
    !stored ||
    stored.owner !== userKey(userId) ||
    stored.fingerprint !== fingerprintQuote(current) ||
    stored.version !== current.version ||
    input.quoteVersion !== current.version
  if (stale) return { ok: false, reason: 'quote-stale' }

  const id = `ord_${crypto.randomUUID().slice(0, 12)}`
  const order: OrderRecord = {
    id,
    owner: userId,
    status: 'pending',
    version: 1,
    receipt: null,
    pendingReceipt: buildReceipt(draft, current, input.network, wallet.address),
    rejectionReason: null,
    settleAt: now + settlement.delayMs,
    outcome: settlement.outcome,
    settleReason: settlement.reason ?? null,
    purchased: current.lines.map((line) => ({
      lineId: line.lineId,
      nftId: line.nftId,
      editionId: line.editionId,
      quantity: line.quantity,
    })),
    createdAt: new Date(now).toISOString(),
  }
  draft.orders[id] = order
  draft.orderKeys[key] = { owner: userId, fingerprint, orderId: id }
  return { ok: true, created: true, order }
}

export type SettleResult = {
  changed: boolean
  /** Catalog updates caused by a confirmed purchase: each is published as nft.updated. */
  nftUpdates: Array<{
    version: number
    data: NonNullable<ReturnType<typeof updateEditions>>['data']
  }>
}

/**
 * Moves a pending order to its outcome once its settlement time has passed.
 * Confirmed: receipt set, stock reduced, purchased quantities leave the cart.
 * Rejected: nothing else changes, so the collector keeps the cart.
 * Terminal orders never change again.
 */
export function settleOrder(draft: MockState, orderId: string, now: number): SettleResult {
  const order = draft.orders[orderId]
  if (!order || order.status !== 'pending' || now < order.settleAt)
    return { changed: false, nftUpdates: [] }

  order.version += 1
  if (order.outcome === 'rejected') {
    order.status = 'rejected'
    order.rejectionReason = order.settleReason ?? 'The payment was refused'
    return { changed: true, nftUpdates: [] }
  }

  order.status = 'confirmed'
  order.receipt = order.pendingReceipt
  const nftUpdates: SettleResult['nftUpdates'] = []
  const cart = draft.carts[userKey(order.owner)]
  for (const bought of order.purchased) {
    const edition = draft.nfts[bought.nftId]?.editions.find(
      (candidate) => candidate.id === bought.editionId,
    )
    if (edition) {
      const update = updateEditions(draft, bought.nftId, [
        { id: bought.editionId, available: edition.available - bought.quantity },
      ])
      if (update) nftUpdates.push(update)
    }
    const line = cart?.lines.find((candidate) => candidate.id === bought.lineId)
    if (cart && line) {
      line.quantity -= bought.quantity
      if (line.quantity <= 0)
        cart.lines = cart.lines.filter((candidate) => candidate.id !== line.id)
    }
  }
  return { changed: true, nftUpdates }
}

/** What GET /orders/:id returns: the public view, never the internal settlement fields. */
export function orderView(order: OrderRecord) {
  return {
    id: order.id,
    status: order.status,
    version: order.version,
    receipt: order.receipt,
    rejectionReason: order.rejectionReason,
  }
}

function buildReceipt(
  state: Readonly<MockState>,
  quote: Quote,
  network: PlaceInput['network'],
  walletAddress: string,
): ReceiptRecord {
  const txHash = `0x${Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('')}`
  return {
    items: quote.lines.map((line) => {
      const nft = state.nfts[line.nftId]!
      const edition = nft.editions.find((candidate) => candidate.id === line.editionId)!
      return {
        nftId: line.nftId,
        editionId: line.editionId,
        name: nft.name,
        editionName: edition.name,
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        lineTotal: line.lineTotal,
      }
    }),
    subtotal: quote.subtotal,
    discount: quote.discount,
    networkFee: quote.networkFee,
    total: quote.total,
    couponCode: quote.couponCode,
    network,
    walletAddress,
    txHash,
    explorerUrl: `https://explorer.example.test/tx/${txHash}`,
  }
}
