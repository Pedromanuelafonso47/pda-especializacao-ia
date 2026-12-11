import { MOCK_SCHEMA_VERSION, type MockState } from '../db/state'
import type { Scenario } from '../scenarios/scenarios'
import { generateCreators, generateNfts } from './catalog'
import { SEED_CREDENTIALS, SEED_USERS } from './identity'

/** Builds the full, known state of a scenario. Pure: same scenario → same state. */
export function buildInitialState(scenario: Scenario): MockState {
  const state: MockState = {
    schemaVersion: MOCK_SCHEMA_VERSION,
    scenarioId: scenario.id,
    creators: generateCreators(),
    nfts: generateNfts(scenario.seed),
    users: Object.fromEntries(
      SEED_USERS.map((user) => [
        user.id,
        { id: user.id, name: user.name, email: user.email, avatar: null },
      ]),
    ),
    credentials: { ...SEED_CREDENTIALS },
    favorites: {},
    carts: {},
    quotes: {},
    orders: {},
    orderKeys: {},
    wallets: {
      usr_ana: [
        {
          id: 'wal-ana-main',
          label: 'Main wallet',
          address: '0x7a3f9c1e5b2d4a6f8e0c1b3d5f7a9e2c4b6d8f0a',
          network: 'ethereum',
          role: 'primary',
          connection: 'disconnected',
        },
      ],
    },
    sessions: {},
    faultUses: {},
    eventSeq: 0,
  }
  scenario.prepare?.(state)
  return state
}
