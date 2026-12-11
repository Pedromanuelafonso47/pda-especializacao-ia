import { describe, expect, it } from 'vitest'
import { buildInitialState } from '../../fixtures'
import { getScenario } from '../../scenarios/scenarios'
import type { MockState, NftRecord } from '../../db/state'
import {
  addLine,
  clearCoupon,
  guestKey,
  mergeGuestCart,
  readCart,
  removeLine,
  setCoupon,
  setQuantity,
  userKey,
} from './service'

const fresh = (): MockState => buildInitialState(getScenario('default'))

/** An NFT with an edition that has stock and a per-order limit above 1. */
const buyable = (state: MockState): NftRecord => {
  const nft = Object.values(state.nfts).find((record) =>
    record.editions.some((edition) => edition.available >= 3 && edition.maxPerOrder >= 3),
  )
  if (!nft) throw new Error('fixture has no buyable NFT')
  return nft
}
const editionOf = (nft: NftRecord) => nft.editions.find((edition) => edition.available >= 3)!

describe('adding to the cart', () => {
  it('adds a line with the requested quantity', () => {
    const state = fresh()
    const nft = buyable(state)
    const edition = editionOf(nft)
    const result = addLine(state, userKey('usr_ana'), {
      nftId: nft.id,
      editionId: edition.id,
      quantity: 2,
    })
    expect(result).toEqual({ ok: true })
    expect(readCart(state, userKey('usr_ana')).lines).toMatchObject([
      { nftId: nft.id, editionId: edition.id, quantity: 2 },
    ])
  })

  it('adding the same edition again increases the quantity instead of a second line', () => {
    const state = fresh()
    const nft = buyable(state)
    const edition = editionOf(nft)
    const input = { nftId: nft.id, editionId: edition.id, quantity: 1 }
    addLine(state, userKey('usr_ana'), input)
    addLine(state, userKey('usr_ana'), input)
    const lines = readCart(state, userKey('usr_ana')).lines
    expect(lines).toHaveLength(1)
    expect(lines[0]!.quantity).toBe(2)
  })

  it('refuses a quantity above the per-order limit or the stock', () => {
    const state = fresh()
    const nft = buyable(state)
    const edition = editionOf(nft)
    const limit = Math.min(edition.available, edition.maxPerOrder)
    const result = addLine(state, userKey('usr_ana'), {
      nftId: nft.id,
      editionId: edition.id,
      quantity: limit + 1,
    })
    expect(result).toEqual({ ok: false, reason: 'availability' })
    expect(readCart(state, userKey('usr_ana')).lines).toEqual([])
  })

  it('refuses an NFT or edition that does not exist', () => {
    const state = fresh()
    expect(
      addLine(state, userKey('usr_ana'), { nftId: 'nope', editionId: 'nope', quantity: 1 }),
    ).toEqual({ ok: false, reason: 'not-found' })
  })

  it('refuses a sold-out edition', () => {
    const state = fresh()
    const nft = buyable(state)
    const edition = editionOf(nft)
    edition.available = 0
    const result = addLine(state, userKey('usr_ana'), {
      nftId: nft.id,
      editionId: edition.id,
      quantity: 1,
    })
    expect(result).toEqual({ ok: false, reason: 'availability' })
  })
})

describe('changing and removing lines', () => {
  it('sets a new quantity within the limit and refuses one above it', () => {
    const state = fresh()
    const nft = buyable(state)
    const edition = editionOf(nft)
    addLine(state, userKey('usr_ana'), { nftId: nft.id, editionId: edition.id, quantity: 1 })
    const lineId = readCart(state, userKey('usr_ana')).lines[0]!.id
    expect(setQuantity(state, userKey('usr_ana'), lineId, 3)).toEqual({ ok: true })
    expect(readCart(state, userKey('usr_ana')).lines[0]!.quantity).toBe(3)
    const limit = Math.min(edition.available, edition.maxPerOrder)
    expect(setQuantity(state, userKey('usr_ana'), lineId, limit + 1)).toEqual({
      ok: false,
      reason: 'availability',
    })
  })

  it('refuses a quantity below one: removing is a separate action', () => {
    const state = fresh()
    const nft = buyable(state)
    const edition = editionOf(nft)
    addLine(state, userKey('usr_ana'), { nftId: nft.id, editionId: edition.id, quantity: 1 })
    const lineId = readCart(state, userKey('usr_ana')).lines[0]!.id
    expect(setQuantity(state, userKey('usr_ana'), lineId, 0)).toEqual({
      ok: false,
      reason: 'invalid',
    })
  })

  it('removes a line, and removing it again is a no-op', () => {
    const state = fresh()
    const nft = buyable(state)
    const edition = editionOf(nft)
    addLine(state, userKey('usr_ana'), { nftId: nft.id, editionId: edition.id, quantity: 1 })
    const lineId = readCart(state, userKey('usr_ana')).lines[0]!.id
    removeLine(state, userKey('usr_ana'), lineId)
    removeLine(state, userKey('usr_ana'), lineId)
    expect(readCart(state, userKey('usr_ana')).lines).toEqual([])
  })
})

describe('coupons', () => {
  it('applies a valid code, and removing it clears the discount', () => {
    const state = fresh()
    expect(setCoupon(state, userKey('usr_ana'), 'WELCOME10')).toEqual({ ok: true })
    expect(readCart(state, userKey('usr_ana')).couponCode).toBe('WELCOME10')
    clearCoupon(state, userKey('usr_ana'))
    expect(readCart(state, userKey('usr_ana')).couponCode).toBeNull()
  })

  it('tells an unknown code from an expired one', () => {
    const state = fresh()
    expect(setCoupon(state, userKey('usr_ana'), 'NOPE')).toEqual({ ok: false, reason: 'invalid' })
    expect(setCoupon(state, userKey('usr_ana'), 'EXPIRED20')).toEqual({
      ok: false,
      reason: 'expired',
    })
  })

  it('matches codes regardless of case and surrounding spaces', () => {
    const state = fresh()
    expect(setCoupon(state, userKey('usr_ana'), '  welcome10 ')).toEqual({ ok: true })
  })
})

describe('owners', () => {
  it('keeps a visitor cart apart from a collector cart', () => {
    const state = fresh()
    const nft = buyable(state)
    const edition = editionOf(nft)
    addLine(state, guestKey('tok-guest'), { nftId: nft.id, editionId: edition.id, quantity: 1 })
    expect(readCart(state, userKey('usr_ana')).lines).toEqual([])
    expect(readCart(state, guestKey('tok-guest')).lines).toHaveLength(1)
  })

  it('moves a visitor cart into the collector cart on sign-in and forgets the guest cart', () => {
    const state = fresh()
    const nft = buyable(state)
    const edition = editionOf(nft)
    addLine(state, userKey('usr_ana'), { nftId: nft.id, editionId: edition.id, quantity: 1 })
    addLine(state, guestKey('tok-guest'), { nftId: nft.id, editionId: edition.id, quantity: 2 })

    mergeGuestCart(state, 'tok-guest', 'usr_ana')

    const merged = readCart(state, userKey('usr_ana')).lines
    expect(merged).toHaveLength(1)
    expect(merged[0]!.quantity).toBe(3)
    expect(readCart(state, guestKey('tok-guest')).lines).toEqual([])
  })

  it('caps merged quantities at the purchase limit', () => {
    const state = fresh()
    const nft = buyable(state)
    const edition = editionOf(nft)
    const limit = Math.min(edition.available, edition.maxPerOrder)
    addLine(state, userKey('usr_ana'), { nftId: nft.id, editionId: edition.id, quantity: limit })
    addLine(state, guestKey('tok-guest'), { nftId: nft.id, editionId: edition.id, quantity: 2 })
    mergeGuestCart(state, 'tok-guest', 'usr_ana')
    expect(readCart(state, userKey('usr_ana')).lines[0]!.quantity).toBe(limit)
  })
})
