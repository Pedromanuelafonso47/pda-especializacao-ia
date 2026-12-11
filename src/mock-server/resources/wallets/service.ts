import type { MockState } from '../../db/state'
import type { WalletNetwork, WalletRole } from '@/contracts/wallets'

export type WalletRecord = {
  id: string
  label: string
  address: string
  network: WalletNetwork
  role: WalletRole
  connection: 'connected' | 'disconnected'
}

export type WalletInput = {
  label: string
  address: string
  network: WalletNetwork
  role: WalletRole
}

export type WalletResult<Value = void> =
  | ({ ok: true } & (Value extends void ? unknown : { wallet: WalletRecord }))
  | { ok: false; reason: 'not-found' | 'duplicate' | 'limit' | 'network-mismatch' }

/** A collector has at most one primary and one secondary wallet. */
export const WALLET_LIMIT = 2

export function listWallets(state: Readonly<MockState>, userId: string): Array<WalletRecord> {
  return state.wallets[userId] ?? []
}

const sameAddress = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

function ensureList(draft: MockState, userId: string): Array<WalletRecord> {
  return (draft.wallets[userId] ??= [])
}

/** Choosing a new primary demotes the current one to secondary: there is only one primary. */
function demoteOtherPrimaries(list: Array<WalletRecord>, keepId: string) {
  for (const wallet of list)
    if (wallet.id !== keepId && wallet.role === 'primary') wallet.role = 'secondary'
}

export function createWallet(
  draft: MockState,
  userId: string,
  input: WalletInput,
): WalletResult<WalletRecord> {
  const list = ensureList(draft, userId)
  if (list.some((wallet) => sameAddress(wallet.address, input.address)))
    return { ok: false, reason: 'duplicate' }
  if (list.length >= WALLET_LIMIT) return { ok: false, reason: 'limit' }
  const wallet: WalletRecord = {
    id: `wal-${crypto.randomUUID().slice(0, 8)}`,
    label: input.label,
    address: input.address,
    network: input.network,
    role: input.role,
    connection: 'disconnected',
  }
  list.push(wallet)
  if (wallet.role === 'primary') demoteOtherPrimaries(list, wallet.id)
  return { ok: true, wallet }
}

export function updateWallet(
  draft: MockState,
  userId: string,
  walletId: string,
  patch: Partial<WalletInput>,
): WalletResult {
  const list = ensureList(draft, userId)
  const wallet = list.find((candidate) => candidate.id === walletId)
  if (!wallet) return { ok: false, reason: 'not-found' }
  const address = patch.address
  if (
    address !== undefined &&
    list.some((other) => other.id !== walletId && sameAddress(other.address, address))
  )
    return { ok: false, reason: 'duplicate' }

  if (patch.label !== undefined) wallet.label = patch.label
  if (patch.address !== undefined) wallet.address = patch.address
  if (patch.network !== undefined && patch.network !== wallet.network) {
    wallet.network = patch.network
    wallet.connection = 'disconnected'
  }
  if (patch.role !== undefined) {
    wallet.role = patch.role
    if (patch.role === 'primary') demoteOtherPrimaries(list, walletId)
  }
  return { ok: true }
}

export function connectWallet(
  draft: MockState,
  userId: string,
  walletId: string,
  network: WalletNetwork,
): WalletResult {
  const wallet = ensureList(draft, userId).find((candidate) => candidate.id === walletId)
  if (!wallet) return { ok: false, reason: 'not-found' }
  if (wallet.network !== network) return { ok: false, reason: 'network-mismatch' }
  wallet.connection = 'connected'
  return { ok: true }
}

export function disconnectWallet(draft: MockState, userId: string, walletId: string): WalletResult {
  const wallet = ensureList(draft, userId).find((candidate) => candidate.id === walletId)
  if (!wallet) return { ok: false, reason: 'not-found' }
  wallet.connection = 'disconnected'
  return { ok: true }
}
