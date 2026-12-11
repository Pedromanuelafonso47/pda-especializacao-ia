import { z } from 'zod'
import { apiPaths, buildPath } from '@/contracts/http'
import {
  walletSchema,
  walletsResponseSchema,
  type CreateWalletRequest,
  type UpdateWalletRequest,
  type WalletNetwork,
} from '@/contracts/wallets'
import { apiCommand, apiRequest } from '@/shared/http'

const connectionResponseSchema = z.object({ connection: z.literal('connected') })

export async function fetchWallets(signal?: AbortSignal) {
  const response = await apiRequest(walletsResponseSchema, {
    method: 'GET',
    url: apiPaths.wallets,
    signal,
  })
  return response.items
}

export function createWallet(input: CreateWalletRequest) {
  return apiRequest(walletSchema, { method: 'POST', url: apiPaths.wallets, data: input })
}

export function updateWallet(walletId: string, patch: UpdateWalletRequest) {
  return apiRequest(walletSchema, {
    method: 'PATCH',
    url: buildPath(apiPaths.wallet, { walletId }),
    data: patch,
  })
}

/** The wallet answers on the network it is asked for; a mismatch or a refusal is an error. */
export function connectWallet(walletId: string, network: WalletNetwork) {
  return apiRequest(connectionResponseSchema, {
    method: 'POST',
    url: buildPath(apiPaths.walletConnection, { walletId }),
    data: { network },
  })
}

export function disconnectWallet(walletId: string) {
  return apiCommand({ method: 'DELETE', url: buildPath(apiPaths.walletConnection, { walletId }) })
}
