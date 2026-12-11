import {
  addCartItemRequestSchema,
  cartSchema,
  couponRequestSchema,
  GUEST_CART_HEADER,
  updateCartItemRequestSchema,
} from '@/contracts/cart'
import { apiPaths } from '@/contracts/http'
import type { MockState } from '../../db/state'
import type { MockRuntime } from '../../runtime'
import { apiError, contractJson, toFieldErrors } from '../../network/responses'
import { bearerToken, findSession } from '../identity/handlers'
import {
  addLine,
  cartView,
  clearCoupon,
  guestKey,
  removeLine,
  setCoupon,
  setQuantity,
  userKey,
  type CartOwnerKey,
  type CartResult,
} from './service'

const GUEST_TOKEN = /^[A-Za-z0-9-]{8,80}$/

/**
 * A collector's cart follows the session; a visitor's follows the X-Guest-Cart token.
 * An expired session is reported as such, so the client sends the collector to sign in.
 */
export function cartOwner(
  db: MockRuntime['db'],
  request: Request,
): { key: CartOwnerKey } | { error: Response } | { key: null } {
  const token = bearerToken(request)
  if (token) {
    const result = db.read((state: Readonly<MockState>) => findSession(state, token))
    if (result.status === 'active') return { key: userKey(result.user.id) }
    if (result.status === 'expired')
      return { error: apiError(401, 'SESSION_EXPIRED', 'Your session has expired') }
  }
  const guest = request.headers.get(GUEST_CART_HEADER)
  if (guest && GUEST_TOKEN.test(guest)) return { key: guestKey(guest) }
  return { key: null }
}

/** A mutation from a visitor without a cart token cannot be stored. */
const NO_CART = () =>
  apiError(422, 'VALIDATION_FAILED', 'Missing cart identifier', {
    [GUEST_CART_HEADER]: ['Required for visitors'],
  })

function result(outcome: CartResult, onOk: () => Response): Response {
  if (outcome.ok) return onOk()
  switch (outcome.reason) {
    case 'not-found':
      return apiError(404, 'NOT_FOUND', 'That NFT edition or cart line does not exist')
    case 'availability':
      return apiError(409, 'AVAILABILITY_CONFLICT', 'Not enough units available for that quantity')
    case 'invalid':
      return apiError(422, 'VALIDATION_FAILED', 'Quantity must be a whole number of at least 1', {
        quantity: ['Must be at least 1'],
      })
    case 'expired':
      return apiError(422, 'COUPON_EXPIRED', 'That coupon has expired')
  }
}

export function cartHandlers({ db, route }: MockRuntime) {
  const respond = (state: Readonly<MockState>, key: CartOwnerKey) =>
    contractJson(cartSchema, cartView(state, key))

  return [
    route('GET', apiPaths.cart, ({ request }) => {
      const owner = cartOwner(db, request)
      if ('error' in owner) return owner.error
      if (!owner.key) return contractJson(cartSchema, { lines: [], couponCode: null })
      return db.read((state) => respond(state, owner.key!))
    }),

    route('POST', apiPaths.cartItems, async ({ request }) => {
      const owner = cartOwner(db, request)
      if ('error' in owner) return owner.error
      if (!owner.key) return NO_CART()
      const parsed = addCartItemRequestSchema.safeParse(await request.json().catch(() => null))
      if (!parsed.success)
        return apiError(
          422,
          'VALIDATION_FAILED',
          'Check the highlighted fields',
          toFieldErrors(parsed.error),
        )
      const key = owner.key
      const outcome = db.write((draft) => addLine(draft, key, parsed.data))
      return result(outcome, () => db.read((state) => respond(state, key)))
    }),

    route<{ lineId: string }>('PATCH', apiPaths.cartItem, async ({ request, params }) => {
      const owner = cartOwner(db, request)
      if ('error' in owner) return owner.error
      if (!owner.key) return NO_CART()
      const parsed = updateCartItemRequestSchema.safeParse(await request.json().catch(() => null))
      if (!parsed.success)
        return apiError(
          422,
          'VALIDATION_FAILED',
          'Check the highlighted fields',
          toFieldErrors(parsed.error),
        )
      const key = owner.key
      const outcome = db.write((draft) =>
        setQuantity(draft, key, params.lineId, parsed.data.quantity),
      )
      return result(outcome, () => db.read((state) => respond(state, key)))
    }),

    route<{ lineId: string }>('DELETE', apiPaths.cartItem, ({ request, params }) => {
      const owner = cartOwner(db, request)
      if ('error' in owner) return owner.error
      if (!owner.key) return NO_CART()
      const key = owner.key
      db.write((draft) => removeLine(draft, key, params.lineId))
      return db.read((state) => respond(state, key))
    }),

    route('PUT', apiPaths.cartCoupon, async ({ request }) => {
      const owner = cartOwner(db, request)
      if ('error' in owner) return owner.error
      if (!owner.key) return NO_CART()
      const parsed = couponRequestSchema.safeParse(await request.json().catch(() => null))
      if (!parsed.success)
        return apiError(
          422,
          'VALIDATION_FAILED',
          'Enter a coupon code',
          toFieldErrors(parsed.error),
        )
      const key = owner.key
      const outcome = db.write((draft) => setCoupon(draft, key, parsed.data.code))
      if (!outcome.ok && outcome.reason === 'invalid')
        return apiError(422, 'COUPON_INVALID', 'That coupon code is not valid')
      return result(outcome, () => db.read((state) => respond(state, key)))
    }),

    route('DELETE', apiPaths.cartCoupon, ({ request }) => {
      const owner = cartOwner(db, request)
      if ('error' in owner) return owner.error
      if (!owner.key) return NO_CART()
      const key = owner.key
      db.write((draft) => clearCoupon(draft, key))
      return db.read((state) => respond(state, key))
    }),
  ]
}
