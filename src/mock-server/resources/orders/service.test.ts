import { describe, expect, it } from 'vitest'
import { EthAmount } from '@/shared/kernel'
import { buildInitialState } from '../../fixtures'
import { getScenario } from '../../scenarios/scenarios'
import type { MockState, NftRecord } from '../../db/state'
import { addLine, readCart, userKey } from '../cart/service'
import { updateEditions } from '../catalog/service'
import { buildQuote, rememberQuote } from '../pricing/service'
import { connectWallet, listWallets } from '../wallets/service'
import { placeOrder, settleOrder, type PlaceInput } from './service'

const ANA = 'usr_ana'
const OWNER = userKey(ANA)
const NOW = Date.parse('2026-06-01T10:00:00.000Z')
const SETTLE_MS = 1_200
const CONFIRM = { delayMs: SETTLE_MS, outcome: 'confirmed' as const }
const DECLINE = {
  delayMs: SETTLE_MS,
  outcome: 'rejected' as const,
  reason: 'Payment declined by the wallet',
}

const fresh = (): MockState => buildInitialState(getScenario('default'))

function buyable(state: MockState): { nft: NftRecord; editionId: string } {
  const nft = Object.values(state.nfts).find((record) =>
    record.editions.some((edition) => edition.available >= 4 && edition.maxPerOrder >= 4),
  )!
  return { nft, editionId: nft.editions.find((edition) => edition.available >= 4)!.id }
}

/** A collector with one cart line, a connected wallet and a fresh quote. */
function ready(state: MockState, quantity = 1) {
  const { nft, editionId } = buyable(state)
  addLine(state, OWNER, { nftId: nft.id, editionId, quantity })
  const wallet = listWallets(state, ANA)[0]!
  connectWallet(state, ANA, wallet.id, wallet.network)
  const quote = buildQuote(state, OWNER, NOW)
  rememberQuote(state, OWNER, quote)
  const input: PlaceInput = {
    quoteId: quote.id,
    quoteVersion: quote.version,
    walletId: wallet.id,
    network: wallet.network,
    collector: { name: 'Ana Colecionadora', email: 'ana@example.test' },
  }
  return { nft, editionId, quote, input }
}

const KEY = 'attempt-0001'

describe('placing an order', () => {
  it('creates a pending order from a current quote', () => {
    const state = fresh()
    const { input } = ready(state)
    const result = placeOrder(state, {
      userId: ANA,
      key: KEY,
      input,
      now: NOW,
      settlement: CONFIRM,
    })
    expect(result).toMatchObject({
      ok: true,
      created: true,
      order: { status: 'pending', receipt: null },
    })
  })

  it('repeating the same attempt returns the same order and creates no second one', () => {
    const state = fresh()
    const { input } = ready(state)
    const first = placeOrder(state, {
      userId: ANA,
      key: KEY,
      input,
      now: NOW,
      settlement: CONFIRM,
    })
    const again = placeOrder(state, {
      userId: ANA,
      key: KEY,
      input,
      now: NOW + 5_000,
      settlement: CONFIRM,
    })
    expect(first.ok && again.ok && again.created).toBe(false)
    expect(first.ok && again.ok && again.order.id).toBe(first.ok && first.order.id)
    expect(Object.keys(state.orders)).toHaveLength(1)
  })

  it('reusing the key with different content is a conflict and creates nothing', () => {
    const state = fresh()
    const { input } = ready(state)
    placeOrder(state, { userId: ANA, key: KEY, input, now: NOW, settlement: CONFIRM })
    const other = placeOrder(state, {
      userId: ANA,
      key: KEY,
      input: { ...input, collector: { ...input.collector, name: 'Someone else' } },
      now: NOW,
      settlement: CONFIRM,
    })
    expect(other).toEqual({ ok: false, reason: 'idempotency' })
    expect(Object.keys(state.orders)).toHaveLength(1)
  })

  it('refuses a quote that no longer matches the cart', () => {
    const state = fresh()
    const { input, nft, editionId } = ready(state)
    addLine(state, OWNER, { nftId: nft.id, editionId, quantity: 1 })
    expect(
      placeOrder(state, { userId: ANA, key: KEY, input, now: NOW, settlement: CONFIRM }),
    ).toEqual({
      ok: false,
      reason: 'quote-stale',
    })
  })

  it('refuses a quote whose price has since changed', () => {
    const state = fresh()
    const { input, nft, editionId } = ready(state)
    const price = EthAmount.add(
      EthAmount.parse(nft.editions.find((edition) => edition.id === editionId)!.price),
      EthAmount.parse('0.1'),
    )
    updateEditions(state, nft.id, [{ id: editionId, price }])
    expect(
      placeOrder(state, { userId: ANA, key: KEY, input, now: NOW, settlement: CONFIRM }),
    ).toEqual({
      ok: false,
      reason: 'quote-stale',
    })
  })

  it('reports a sold-out edition in preference to a stale quote', () => {
    const state = fresh()
    const { input, nft, editionId } = ready(state)
    updateEditions(state, nft.id, [{ id: editionId, available: 0 }])
    expect(
      placeOrder(state, { userId: ANA, key: KEY, input, now: NOW, settlement: CONFIRM }),
    ).toEqual({
      ok: false,
      reason: 'availability',
    })
  })

  it('needs a connected wallet on the chosen network', () => {
    const state = fresh()
    const { input } = ready(state)
    state.wallets[ANA]![0]!.connection = 'disconnected'
    expect(
      placeOrder(state, { userId: ANA, key: KEY, input, now: NOW, settlement: CONFIRM }),
    ).toEqual({
      ok: false,
      reason: 'wallet',
    })
  })
})

describe('settling an order', () => {
  it('confirms after the delay: stock drops, purchased lines leave the cart, the receipt is set', () => {
    const state = fresh()
    const { input, nft, editionId } = ready(state, 2)
    const created = placeOrder(state, {
      userId: ANA,
      key: KEY,
      input,
      now: NOW,
      settlement: CONFIRM,
    })
    if (!created.ok) throw new Error('order not created')
    const before = nft.editions.find((edition) => edition.id === editionId)!.available

    const settled = settleOrder(state, created.order.id, NOW + SETTLE_MS)
    expect(settled.changed).toBe(true)

    const order = state.orders[created.order.id]!
    expect(order.status).toBe('confirmed')
    expect(order.receipt?.items).toEqual([expect.objectContaining({ quantity: 2 })])
    expect(nft.editions.find((edition) => edition.id === editionId)!.available).toBe(before - 2)
    expect(readCart(state, OWNER).lines).toEqual([])
  })

  it('does not settle before the delay has passed', () => {
    const state = fresh()
    const { input } = ready(state)
    const created = placeOrder(state, {
      userId: ANA,
      key: KEY,
      input,
      now: NOW,
      settlement: CONFIRM,
    })
    if (!created.ok) throw new Error('order not created')
    expect(settleOrder(state, created.order.id, NOW + SETTLE_MS - 1).changed).toBe(false)
    expect(state.orders[created.order.id]!.status).toBe('pending')
  })

  it('a declined payment is rejected with its reason and keeps the cart', () => {
    const state = fresh()
    const { input } = ready(state, 1)
    const created = placeOrder(state, {
      userId: ANA,
      key: KEY,
      input,
      now: NOW,
      settlement: DECLINE,
    })
    if (!created.ok) throw new Error('order not created')
    settleOrder(state, created.order.id, NOW + SETTLE_MS)
    const order = state.orders[created.order.id]!
    expect(order).toMatchObject({
      status: 'rejected',
      rejectionReason: 'Payment declined by the wallet',
      receipt: null,
    })
    expect(readCart(state, OWNER).lines).toHaveLength(1)
  })

  it('a terminal order never changes again', () => {
    const state = fresh()
    const { input } = ready(state)
    const created = placeOrder(state, {
      userId: ANA,
      key: KEY,
      input,
      now: NOW,
      settlement: CONFIRM,
    })
    if (!created.ok) throw new Error('order not created')
    settleOrder(state, created.order.id, NOW + SETTLE_MS)
    const version = state.orders[created.order.id]!.version
    expect(settleOrder(state, created.order.id, NOW + 999_999).changed).toBe(false)
    expect(state.orders[created.order.id]!.version).toBe(version)
  })

  it('the receipt keeps the prices of the moment, even after the catalog changes', () => {
    const state = fresh()
    const { input, nft, editionId } = ready(state, 1)
    const created = placeOrder(state, {
      userId: ANA,
      key: KEY,
      input,
      now: NOW,
      settlement: CONFIRM,
    })
    if (!created.ok) throw new Error('order not created')
    const paidPrice = nft.editions.find((edition) => edition.id === editionId)!.price
    updateEditions(state, nft.id, [{ id: editionId, price: EthAmount.parse('9') }])
    settleOrder(state, created.order.id, NOW + SETTLE_MS)
    expect(state.orders[created.order.id]!.receipt!.items[0]!.unitPrice).toBe(paidPrice)
  })
})
