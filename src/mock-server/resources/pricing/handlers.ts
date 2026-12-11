import { apiPaths } from '@/contracts/http'
import { quoteSchema } from '@/contracts/pricing'
import type { MockRuntime } from '../../runtime'
import { apiError, contractJson } from '../../network/responses'
import { cartOwner } from '../cart/handlers'
import { buildQuote } from './service'

export function pricingHandlers({ db, route }: MockRuntime) {
  return [
    route('POST', apiPaths.quotes, ({ request }) => {
      const owner = cartOwner(db, request)
      if ('error' in owner) return owner.error
      if (!owner.key) return apiError(422, 'VALIDATION_FAILED', 'Missing cart identifier')
      const key = owner.key
      const quote = db.read((state) => buildQuote(state, key, Date.now()))
      return contractJson(quoteSchema, quote)
    }),
  ]
}
