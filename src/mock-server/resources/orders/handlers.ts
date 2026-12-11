import { apiPaths } from '@/contracts/http'
import { createOrderRequestSchema, orderSchema, ORDER_KEY_HEADER } from '@/contracts/orders'
import type { MockState } from '../../db/state'
import type { MockRuntime } from '../../runtime'
import { apiError, contractJson, toFieldErrors } from '../../network/responses'
import { nftUpdatedEvent, orderUpdatedEvent } from '../../realtime/events'
import { getScenario } from '../../scenarios/scenarios'
import { requireCollector } from '../identity/handlers'
import { placeOrder, orderView, settleOrder, type Settlement } from './service'

const KEY = /^[A-Za-z0-9-]{8,80}$/
const DEFAULT_SETTLEMENT: Settlement = { delayMs: 1_200, outcome: 'confirmed' }

function settlementOf(state: Readonly<MockState>): Settlement {
  return getScenario(state.scenarioId).settlement ?? DEFAULT_SETTLEMENT
}

export function ordersHandlers({ db, hub, route }: MockRuntime) {
  return [
    route('POST', apiPaths.orders, async ({ request }) => {
      const who = requireCollector(db, request)
      if ('error' in who) return who.error

      const key = request.headers.get(ORDER_KEY_HEADER)
      if (!key || !KEY.test(key))
        return apiError(422, 'VALIDATION_FAILED', 'Missing purchase attempt key', {
          [ORDER_KEY_HEADER]: ['Send a key between 8 and 80 letters, digits or dashes'],
        })

      const parsed = createOrderRequestSchema.safeParse(await request.json().catch(() => null))
      if (!parsed.success)
        return apiError(
          422,
          'VALIDATION_FAILED',
          'Check the highlighted fields',
          toFieldErrors(parsed.error),
        )

      const now = Date.now()
      const result = db.write((draft) =>
        placeOrder(draft, {
          userId: who.userId,
          key,
          input: parsed.data,
          now,
          settlement: settlementOf(draft),
        }),
      )

      if (!result.ok) {
        switch (result.reason) {
          case 'idempotency':
            return apiError(
              409,
              'IDEMPOTENCY_CONFLICT',
              'This purchase attempt was already sent with different content',
            )
          case 'availability':
            return apiError(
              409,
              'AVAILABILITY_CONFLICT',
              'An item in your cart is no longer available in that quantity',
            )
          case 'quote-stale':
            return apiError(
              409,
              'QUOTE_STALE',
              'The prices or fees changed since you reviewed them',
            )
          case 'wallet':
            return apiError(
              422,
              'VALIDATION_FAILED',
              'Connect the chosen wallet on its network first',
              {
                walletId: ['This wallet is not connected on the chosen network'],
              },
            )
          case 'empty':
            return apiError(422, 'VALIDATION_FAILED', 'Your cart is empty', {
              cart: ['Add an NFT first'],
            })
        }
      }

      const body = db.read(() => orderSchema.parse(orderView(result.order)))
      return contractJson(orderSchema, body, { status: result.created ? 201 : 200 })
    }),

    route<{ orderId: string }>('GET', apiPaths.order, ({ request, params }) => {
      const who = requireCollector(db, request)
      if ('error' in who) return who.error

      const owner = db.read((state) => state.orders[params.orderId]?.owner)
      if (owner === undefined)
        return apiError(404, 'NOT_FOUND', `Order ${params.orderId} not found`)
      if (owner !== who.userId)
        return apiError(403, 'FORBIDDEN', 'This order belongs to another collector')

      // Settlement happens when an order is read after its time: a reload never leaves an order stuck.
      const settled = db.write((draft) => settleOrder(draft, params.orderId, Date.now()))
      if (settled.changed) {
        const order = db.read((state) => state.orders[params.orderId]!)
        for (const update of settled.nftUpdates) hub.publish(nftUpdatedEvent(db, update))
        hub.publish(orderUpdatedEvent(db, order))
      }

      const view = db.read((state) => orderView(state.orders[params.orderId]!))
      return contractJson(orderSchema, view)
    }),
  ]
}
