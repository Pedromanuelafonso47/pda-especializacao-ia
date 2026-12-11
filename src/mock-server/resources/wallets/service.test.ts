import { describe, expect, it } from 'vitest'
import { buildInitialState } from '../../fixtures'
import { getScenario } from '../../scenarios/scenarios'
import type { MockState } from '../../db/state'
import { connectWallet, createWallet, disconnectWallet, listWallets, updateWallet } from './service'

const ANA = 'usr_ana'
const ADDRESS_B = '0x2222222222222222222222222222222222222222'
const ADDRESS_C = '0x3333333333333333333333333333333333333333'
const fresh = (): MockState => buildInitialState(getScenario('default'))

describe('creating wallets', () => {
  it('registers a wallet for the collector', () => {
    const state = fresh()
    const before = listWallets(state, ANA).length
    const result = createWallet(state, ANA, {
      label: 'Cold',
      address: ADDRESS_B,
      network: 'polygon',
      role: 'secondary',
    })
    expect(result.ok).toBe(true)
    expect(listWallets(state, ANA)).toHaveLength(before + 1)
  })

  it('refuses the same address twice for one collector', () => {
    const state = fresh()
    createWallet(state, ANA, { label: 'A', address: ADDRESS_B, network: 'base', role: 'secondary' })
    const again = createWallet(state, ANA, {
      label: 'A2',
      address: ADDRESS_B.toUpperCase().replace('0X', '0x'),
      network: 'base',
      role: 'secondary',
    })
    expect(again).toEqual({ ok: false, reason: 'duplicate' })
  })

  it('keeps at most two wallets per collector', () => {
    const state = fresh()
    const current = listWallets(state, ANA).length
    if (current < 2)
      createWallet(state, ANA, {
        label: 'x',
        address: ADDRESS_B,
        network: 'base',
        role: 'secondary',
      })
    const full = createWallet(state, ANA, {
      label: 'y',
      address: ADDRESS_C,
      network: 'base',
      role: 'secondary',
    })
    expect(full).toEqual({ ok: false, reason: 'limit' })
  })

  it('makes the old primary secondary when a new primary is chosen', () => {
    const state = fresh()
    const oldPrimary = listWallets(state, ANA).find((wallet) => wallet.role === 'primary')!
    createWallet(state, ANA, {
      label: 'New main',
      address: ADDRESS_B,
      network: oldPrimary.network,
      role: 'primary',
    })
    const wallets = listWallets(state, ANA)
    expect(wallets.filter((wallet) => wallet.role === 'primary')).toHaveLength(1)
    expect(wallets.find((wallet) => wallet.id === oldPrimary.id)!.role).toBe('secondary')
  })
})

describe('editing wallets', () => {
  it('changing the network disconnects the wallet', () => {
    const state = fresh()
    const wallet = listWallets(state, ANA)[0]!
    connectWallet(state, ANA, wallet.id, wallet.network)
    updateWallet(state, ANA, wallet.id, { network: wallet.network === 'base' ? 'polygon' : 'base' })
    expect(listWallets(state, ANA)[0]!.connection).toBe('disconnected')
  })

  it('does not let a collector edit another collector’s wallet', () => {
    const state = fresh()
    const wallet = listWallets(state, ANA)[0]!
    expect(updateWallet(state, 'usr_bruno', wallet.id, { label: 'hijack' })).toEqual({
      ok: false,
      reason: 'not-found',
    })
  })
})

describe('connecting wallets', () => {
  it('connects on the wallet’s own network', () => {
    const state = fresh()
    const wallet = listWallets(state, ANA)[0]!
    expect(connectWallet(state, ANA, wallet.id, wallet.network)).toEqual({ ok: true })
    expect(listWallets(state, ANA)[0]!.connection).toBe('connected')
  })

  it('refuses a network the wallet is not on', () => {
    const state = fresh()
    const wallet = listWallets(state, ANA)[0]!
    const other = wallet.network === 'base' ? 'polygon' : 'base'
    expect(connectWallet(state, ANA, wallet.id, other)).toEqual({
      ok: false,
      reason: 'network-mismatch',
    })
  })

  it('disconnects, and disconnecting twice is harmless', () => {
    const state = fresh()
    const wallet = listWallets(state, ANA)[0]!
    connectWallet(state, ANA, wallet.id, wallet.network)
    disconnectWallet(state, ANA, wallet.id)
    disconnectWallet(state, ANA, wallet.id)
    expect(listWallets(state, ANA)[0]!.connection).toBe('disconnected')
  })
})
