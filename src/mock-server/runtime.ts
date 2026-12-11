import { controlHandlers } from './control/handlers'
import { createMockDb, type MockDb } from './db/mock-db'
import type { StorageAdapter } from './db/storage'
import { createNetworkConditions, createRoute } from './network/network'
import { createRealtimeHub, type RealtimeHub } from './realtime/hub'
import { catalogHandlers } from './resources/catalog/handlers'
import { cartHandlers } from './resources/cart/handlers'
import { collectorHandlers } from './resources/collector/handlers'
import { favoritesHandlers } from './resources/favorites/handlers'
import { pricingHandlers } from './resources/pricing/handlers'
import { walletsHandlers } from './resources/wallets/handlers'
import { ordersHandlers } from './resources/orders/handlers'
import { findSession, identityHandlers } from './resources/identity/handlers'

/**
 * Wires the simulated backend: one db, one set of network conditions, one
 * realtime hub, shared by every handler. `handlers` is what MSW runs.
 */
export function createMockRuntime({ storage }: { storage: StorageAdapter }) {
  const db = createMockDb({ storage })
  const network = createNetworkConditions(db)
  const hub = createRealtimeHub({
    resolveUserId: (token) => {
      const result = db.read((state) => findSession(state, token))
      return result.status === 'active' ? result.user.id : null
    },
  })

  const runtime: MockRuntime = {
    db,
    hub,
    route: createRoute(network),
    reset(scenarioId: string) {
      db.reset(scenarioId)
      network.sync()
      // Connections belong to the previous world (users/sessions may not exist anymore).
      hub.dropAll()
    },
  }

  return {
    ...runtime,
    handlers: [
      ...controlHandlers(runtime),
      ...identityHandlers(runtime),
      ...catalogHandlers(runtime),
      ...favoritesHandlers(runtime),
      ...cartHandlers(runtime),
      ...pricingHandlers(runtime),
      ...walletsHandlers(runtime),
      ...ordersHandlers(runtime),
      ...collectorHandlers(runtime),
      hub.handler,
    ],
  }
}

/** What every handler factory receives. */
export type MockRuntime = {
  db: MockDb
  hub: RealtimeHub
  route: ReturnType<typeof createRoute>
  /** Restores a scenario: data, network conditions and realtime connections. */
  reset: (scenarioId: string) => void
}
