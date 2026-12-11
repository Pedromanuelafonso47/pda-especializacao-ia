import { describe, expect, it } from 'vitest'
import { EthAmount } from '@/shared/kernel'
import { buildInitialState } from '../../fixtures'
import { getScenario } from '../../scenarios/scenarios'
import type { MockState, NftRecord } from '../../db/state'
import { addLine, setCoupon, userKey } from '../cart/service'
import { updateEditions } from '../catalog/service'
import { buildQuote } from './service'

const USER = userKey('usr_ana')
const fresh = (): MockState => buildInitialState(getScenario('default'))
const buyable = (state: MockState): { nft: NftRecord; editionId: string; price: string } => {
  const nft = Object.values(state.nfts).find((record) =>
    record.editions.some((edition) => edition.available >= 3 && edition.maxPerOrder >= 3),
  )!
  const edition = nft.editions.find((candidate) => candidate.available >= 3)!
  return { nft, editionId: edition.id, price: edition.price }
}

describe('buildQuote', () => {
  it('is all zeros for an empty cart', () => {
    const quote = buildQuote(fresh(), USER, Date.now())
    expect(quote.lines).toEqual([])
    expect(quote.total).toBe('0')
    expect(quote.networkFee).toBe('0')
    expect(quote.issues).toEqual([])
  })

  it('prices each line as unit price times quantity, plus one network fee', () => {
    const state = fresh()
    const { nft, editionId, price } = buyable(state)
    addLine(state, USER, { nftId: nft.id, editionId, quantity: 2 })
    const quote = buildQuote(state, USER, Date.now())
    const expectedSubtotal = EthAmount.mul(EthAmount.parse(price), 2)
    expect(quote.subtotal).toBe(expectedSubtotal)
    expect(quote.discount).toBe('0')
    expect(quote.total).toBe(EthAmount.add(expectedSubtotal, EthAmount.parse(quote.networkFee)))
    expect(EthAmount.isZero(EthAmount.parse(quote.networkFee))).toBe(false)
  })

  it('applies a percentage coupon to the subtotal only', () => {
    const state = fresh()
    const { nft, editionId, price } = buyable(state)
    addLine(state, USER, { nftId: nft.id, editionId, quantity: 1 })
    setCoupon(state, USER, 'WELCOME10')
    const quote = buildQuote(state, USER, Date.now())
    const subtotal = EthAmount.parse(price)
    expect(quote.couponCode).toBe('WELCOME10')
    expect(quote.discount).toBe(EthAmount.percent(subtotal, 1_000))
    expect(quote.total).toBe(
      EthAmount.add(
        EthAmount.sub(subtotal, EthAmount.parse(quote.discount)),
        EthAmount.parse(quote.networkFee),
      ),
    )
  })

  it('keeps decimal precision: three lines of 0.1 ETH sum to exactly 0.3', () => {
    const state = fresh()
    const { nft, editionId } = buyable(state)
    nft.editions.find((edition) => edition.id === editionId)!.price = '0.1'
    addLine(state, USER, { nftId: nft.id, editionId, quantity: 3 })
    expect(buildQuote(state, USER, Date.now()).subtotal).toBe('0.3')
  })

  it('reports insufficient stock when availability drops below the quantity in the cart', () => {
    const state = fresh()
    const { nft, editionId } = buyable(state)
    addLine(state, USER, { nftId: nft.id, editionId, quantity: 3 })
    updateEditions(state, nft.id, [{ id: editionId, available: 1 }])
    const quote = buildQuote(state, USER, Date.now())
    expect(quote.issues).toEqual([{ lineId: quote.lines[0]!.lineId, kind: 'insufficient-stock' }])
  })

  it('reports a sold-out edition', () => {
    const state = fresh()
    const { nft, editionId } = buyable(state)
    addLine(state, USER, { nftId: nft.id, editionId, quantity: 1 })
    updateEditions(state, nft.id, [{ id: editionId, available: 0 }])
    const quote = buildQuote(state, USER, Date.now())
    expect(quote.issues.map((issue) => issue.kind)).toEqual(['sold-out'])
  })

  it('changes its version when a price or stock changes', () => {
    const state = fresh()
    const { nft, editionId, price } = buyable(state)
    addLine(state, USER, { nftId: nft.id, editionId, quantity: 1 })
    const before = buildQuote(state, USER, Date.now()).version
    updateEditions(state, nft.id, [
      { id: editionId, price: EthAmount.add(EthAmount.parse(price), EthAmount.parse('0.01')) },
    ])
    expect(buildQuote(state, USER, Date.now()).version).not.toBe(before)
  })
})

describe('price changes since the line was added', () => {
  it('prices at the current price and reports price-changed for the line', () => {
    const state = fresh()
    const { nft, editionId, price } = buyable(state)
    addLine(state, USER, { nftId: nft.id, editionId, quantity: 1 })
    const newPrice = EthAmount.add(EthAmount.parse(price), EthAmount.parse('0.5'))
    updateEditions(state, nft.id, [{ id: editionId, price: newPrice }])
    const quote = buildQuote(state, USER, Date.now())
    expect(quote.lines[0]!.unitPrice).toBe(newPrice)
    expect(quote.issues).toEqual([{ lineId: quote.lines[0]!.lineId, kind: 'price-changed' }])
  })
})
