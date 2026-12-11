import type { ApiErrorCode } from '@/contracts/errors'
import type { MockState } from '../db/state'

export type LatencyProfile =
  | { kind: 'range'; minMs: number; maxMs: number }
  /** Odd requests are slow, even ones fast: forces out-of-order responses. */
  | { kind: 'alternating'; slowMs: number; fastMs: number }

export type FaultEffect =
  | { kind: 'http-error'; status: number; code: ApiErrorCode; message?: string }
  | { kind: 'network-error' }
  /** Never answers; the client's own timeout fires. */
  | { kind: 'timeout' }
  /** The request is processed, then the answer is lost: the client sees a timeout after the effect happened. */
  | { kind: 'lost-response' }

export type FaultRule = {
  id: string
  /** Contract path pattern (e.g. '/nfts', '/nfts/:nftId') or '*' for every API route. */
  path: string
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  effect: FaultEffect
  /** Fire only the first N matching requests; omitted = always. */
  times?: number
}

export type Scenario = {
  id: string
  label: string
  description: string
  seed: number
  latency: LatencyProfile
  /** Applies to GET /nfts (list) only when set: used by out-of-order. */
  listLatency?: LatencyProfile
  faults: Array<FaultRule>
  /** Lifetime of sessions created while this scenario runs. Default: 8 hours. */
  sessionTtlMs?: number
  /** How simulated payments settle. Default: confirmed after 1.2 s. */
  settlement?: { delayMs: number; outcome: 'confirmed' | 'rejected'; reason?: string }
  prepare?: (state: MockState) => void
}

const DEFAULT_SEED = 20_261_014
const realistic: LatencyProfile = { kind: 'range', minMs: 60, maxMs: 180 }

/**
 * Deterministic, named scenarios. Select with `?scenario=<id>` (resets the
 * state), the demo devtools panel, or POST /__mock/reset. More scenarios
 * (session-expired, coupon-expired, price-change-at-checkout, ...) are added
 * with the slices that own those flows.
 */
export const SCENARIOS: ReadonlyArray<Scenario> = [
  {
    id: 'default',
    label: 'Default',
    description: 'Full catalog, realistic latency, no failures.',
    seed: DEFAULT_SEED,
    latency: realistic,
    faults: [],
  },
  {
    id: 'empty-catalog',
    label: 'Empty catalog',
    description: 'No NFTs at all: empty states everywhere.',
    seed: DEFAULT_SEED,
    latency: realistic,
    faults: [],
    prepare: (state) => {
      state.nfts = {}
    },
  },
  {
    id: 'slow-network',
    label: 'Slow network',
    description: 'Every API call takes 2.5s: skeletons stay visible.',
    seed: DEFAULT_SEED,
    latency: { kind: 'range', minMs: 2_500, maxMs: 2_500 },
    faults: [],
  },
  {
    id: 'variable-latency',
    label: 'Variable latency',
    description: 'Seeded latency between 100ms and 2s.',
    seed: DEFAULT_SEED,
    latency: { kind: 'range', minMs: 100, maxMs: 2_000 },
    faults: [],
  },
  {
    id: 'out-of-order',
    label: 'Out-of-order responses',
    description: 'Catalog list requests alternate 1.5s / 150ms, so older requests answer last.',
    seed: DEFAULT_SEED,
    latency: realistic,
    listLatency: { kind: 'alternating', slowMs: 1_500, fastMs: 150 },
    faults: [],
  },
  {
    id: 'session-expired',
    label: 'Session expires quickly',
    description: 'Sessions last 4 seconds: expiry during navigation and checkout is reproducible.',
    seed: DEFAULT_SEED,
    latency: realistic,
    faults: [],
    sessionTtlMs: 4_000,
  },
  {
    id: 'payment-declined',
    label: 'Payment declined',
    description:
      'Orders are accepted but the payment is refused a moment later. The cart stays as it was.',
    seed: DEFAULT_SEED,
    latency: realistic,
    faults: [],
    settlement: { delayMs: 1_200, outcome: 'rejected', reason: 'Payment declined by the wallet' },
  },
  {
    id: 'order-response-lost',
    label: 'Order answer lost',
    description:
      'The first order is created but its answer never arrives. The retry must recover the same order.',
    seed: DEFAULT_SEED,
    latency: realistic,
    faults: [
      {
        id: 'order-created-then-lost',
        path: '/orders',
        method: 'POST',
        effect: { kind: 'lost-response' },
        times: 1,
      },
    ],
  },
  {
    id: 'wallet-rejects',
    label: 'Wallet rejects the connection',
    description:
      'Every connection attempt is refused by the wallet (409 WALLET_REJECTED). Registration and edits still work.',
    seed: DEFAULT_SEED,
    latency: realistic,
    faults: [
      {
        id: 'wallet-connect-rejected',
        path: '/me/wallets/:walletId/connect',
        method: 'POST',
        effect: {
          kind: 'http-error',
          status: 409,
          code: 'WALLET_REJECTED',
          message: 'The wallet refused the connection',
        },
      },
    ],
  },
  {
    id: 'favorites-unavailable',
    label: 'Favorites unavailable',
    description: 'Changing favorites always fails with 503: optimistic updates must roll back.',
    seed: DEFAULT_SEED,
    latency: realistic,
    faults: [
      {
        id: 'favorites-put',
        path: '/me/favorites/:nftId',
        method: 'PUT',
        effect: {
          kind: 'http-error',
          status: 503,
          code: 'TRANSIENT',
          message: 'Favorites are temporarily unavailable',
        },
      },
      {
        id: 'favorites-delete',
        path: '/me/favorites/:nftId',
        method: 'DELETE',
        effect: {
          kind: 'http-error',
          status: 503,
          code: 'TRANSIENT',
          message: 'Favorites are temporarily unavailable',
        },
      },
    ],
  },
  {
    id: 'flaky-catalog',
    label: 'Flaky catalog',
    description:
      'The first 3 catalog list requests fail with 503, then it recovers (retry → error → manual retry succeeds).',
    seed: DEFAULT_SEED,
    latency: realistic,
    faults: [
      {
        id: 'flaky-list',
        path: '/nfts',
        method: 'GET',
        times: 3,
        effect: {
          kind: 'http-error',
          status: 503,
          code: 'TRANSIENT',
          message: 'Catalog temporarily unavailable',
        },
      },
    ],
  },
  {
    id: 'server-errors',
    label: 'Server errors',
    description: 'Catalog endpoints always answer 500.',
    seed: DEFAULT_SEED,
    latency: realistic,
    faults: [
      {
        id: 'catalog-500',
        path: '/nfts',
        method: 'GET',
        effect: { kind: 'http-error', status: 500, code: 'TRANSIENT', message: 'Internal error' },
      },
      {
        id: 'highlights-500',
        path: '/nfts/highlights',
        method: 'GET',
        effect: { kind: 'http-error', status: 500, code: 'TRANSIENT', message: 'Internal error' },
      },
    ],
  },
  {
    id: 'offline',
    label: 'Offline',
    description: 'Every API request fails at the network level.',
    seed: DEFAULT_SEED,
    latency: realistic,
    faults: [{ id: 'offline', path: '*', effect: { kind: 'network-error' } }],
  },
]

export function findScenario(id: string): Scenario | undefined {
  return SCENARIOS.find((scenario) => scenario.id === id)
}

export function getScenario(id: string): Scenario {
  return findScenario(id) ?? SCENARIOS[0]!
}
