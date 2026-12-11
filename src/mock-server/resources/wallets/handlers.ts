import { HttpResponse } from 'msw'
import type { ZodError } from 'zod'
import {
  connectWalletRequestSchema,
  createWalletRequestSchema,
  updateWalletRequestSchema,
  walletSchema,
  walletsResponseSchema,
} from '@/contracts/wallets'
import { apiPaths } from '@/contracts/http'
import type { MockRuntime } from '../../runtime'
import { apiError, contractJson, toFieldErrors } from '../../network/responses'
import { requireCollector } from '../identity/handlers'
import {
  connectWallet,
  createWallet,
  disconnectWallet,
  listWallets,
  updateWallet,
  type WalletResult,
} from './service'

/** Maps a failed wallet rule to the API answer. */
function failure(result: Extract<WalletResult, { ok: false }>) {
  switch (result.reason) {
    case 'not-found':
      return apiError(404, 'NOT_FOUND', 'Wallet not found')
    case 'duplicate':
      return apiError(409, 'WALLET_DUPLICATE', 'This address is already registered', {
        address: ['This address is already in your wallets'],
      })
    case 'limit':
      return apiError(409, 'WALLET_LIMIT_REACHED', 'You can register at most two wallets')
    case 'network-mismatch':
      return apiError(422, 'VALIDATION_FAILED', 'The wallet is on another network', {
        network: ['Choose the network this wallet is on'],
      })
  }
}

const invalid = (error: ZodError) =>
  apiError(422, 'VALIDATION_FAILED', 'Check the highlighted fields', toFieldErrors(error))

export function walletsHandlers({ db, route }: MockRuntime) {
  return [
    route('GET', apiPaths.wallets, ({ request }) => {
      const who = requireCollector(db, request)
      if ('error' in who) return who.error
      const items = db.read((state) => listWallets(state, who.userId))
      return contractJson(walletsResponseSchema, { items })
    }),

    route('POST', apiPaths.wallets, async ({ request }) => {
      const who = requireCollector(db, request)
      if ('error' in who) return who.error
      const parsed = createWalletRequestSchema.safeParse(await request.json().catch(() => null))
      if (!parsed.success) return invalid(parsed.error)
      const result = db.write((draft) => createWallet(draft, who.userId, parsed.data))
      if (!result.ok) return failure(result)
      return contractJson(walletSchema, result.wallet, { status: 201 })
    }),

    route<{ walletId: string }>('PATCH', apiPaths.wallet, async ({ request, params }) => {
      const who = requireCollector(db, request)
      if ('error' in who) return who.error
      const parsed = updateWalletRequestSchema.safeParse(await request.json().catch(() => null))
      if (!parsed.success) return invalid(parsed.error)
      const result = db.write((draft) =>
        updateWallet(draft, who.userId, params.walletId, parsed.data),
      )
      if (!result.ok) return failure(result)
      const wallet = db.read((state) =>
        listWallets(state, who.userId).find((item) => item.id === params.walletId)!,
      )
      return contractJson(walletSchema, wallet)
    }),

    route<{ walletId: string }>('POST', apiPaths.walletConnection, async ({ request, params }) => {
      const who = requireCollector(db, request)
      if ('error' in who) return who.error
      const parsed = connectWalletRequestSchema.safeParse(await request.json().catch(() => null))
      if (!parsed.success) return invalid(parsed.error)
      const result = db.write((draft) =>
        connectWallet(draft, who.userId, params.walletId, parsed.data.network),
      )
      if (!result.ok) return failure(result)
      return HttpResponse.json({ connection: 'connected' })
    }),

    route<{ walletId: string }>('DELETE', apiPaths.walletConnection, ({ request, params }) => {
      const who = requireCollector(db, request)
      if ('error' in who) return who.error
      const result = db.write((draft) => disconnectWallet(draft, who.userId, params.walletId))
      if (!result.ok) return failure(result)
      return new HttpResponse(null, { status: 204 })
    }),
  ]
}
