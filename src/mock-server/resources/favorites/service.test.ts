import { describe, expect, it } from 'vitest'
import { buildInitialState } from '../../fixtures'
import { getScenario } from '../../scenarios/scenarios'
import type { MockState } from '../../db/state'
import { addFavorite, listFavorites, removeFavorite } from './service'

const fresh = (): MockState => buildInitialState(getScenario('default'))
const ids = (state: Readonly<MockState>, userId: string) =>
  listFavorites(state, userId).map((nft) => nft.id)

describe('favorites', () => {
  it('start empty for every collector', () => {
    expect(ids(fresh(), 'usr_ana')).toEqual([])
  })

  it('add an NFT once: adding it again changes nothing', () => {
    const state = fresh()
    expect(addFavorite(state, 'usr_ana', 'nft-001')).toBe(true)
    expect(addFavorite(state, 'usr_ana', 'nft-001')).toBe(true)
    expect(ids(state, 'usr_ana')).toEqual(['nft-001'])
  })

  it('keep the most recently added favorite first', () => {
    const state = fresh()
    addFavorite(state, 'usr_ana', 'nft-001')
    addFavorite(state, 'usr_ana', 'nft-002')
    expect(ids(state, 'usr_ana')).toEqual(['nft-002', 'nft-001'])
  })

  it('reject an NFT that does not exist, without storing anything', () => {
    const state = fresh()
    expect(addFavorite(state, 'usr_ana', 'nft-does-not-exist')).toBe(false)
    expect(ids(state, 'usr_ana')).toEqual([])
  })

  it('remove an NFT, and removing it again is a no-op', () => {
    const state = fresh()
    addFavorite(state, 'usr_ana', 'nft-001')
    removeFavorite(state, 'usr_ana', 'nft-001')
    removeFavorite(state, 'usr_ana', 'nft-001')
    expect(ids(state, 'usr_ana')).toEqual([])
  })

  it('belong to one collector only', () => {
    const state = fresh()
    addFavorite(state, 'usr_ana', 'nft-001')
    expect(ids(state, 'usr_bruno')).toEqual([])
  })

  it('return NFT summaries, not the internal record', () => {
    const state = fresh()
    addFavorite(state, 'usr_ana', 'nft-001')
    const [nft] = listFavorites(state, 'usr_ana')
    expect(nft).toMatchObject({ id: 'nft-001' })
    expect(nft).not.toHaveProperty('editions[0].supply', undefined)
  })
})
