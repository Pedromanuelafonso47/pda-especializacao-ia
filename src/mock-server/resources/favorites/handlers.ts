import { HttpResponse } from 'msw'
import { apiPaths } from '@/contracts/http'
import { favoritesResponseSchema } from '@/contracts/favorites'
import type { MockState } from '../../db/state'
import type { MockRuntime } from '../../runtime'
import { apiError, contractJson } from '../../network/responses'
import { bearerToken, findSession } from '../identity/handlers'
import { toSummary } from '../catalog/service'
import { addFavorite, listFavorites, removeFavorite } from './service'

/** Favorites need a live session. Visitors get the same 401 the identity slice uses. */
function collectorId(db: MockRuntime['db'], request: Request) {
  const result = db.read((state: Readonly<MockState>) => findSession(state, bearerToken(request)))
  if (result.status === 'expired')
    return { error: apiError(401, 'SESSION_EXPIRED', 'Your session has expired') }
  if (result.status === 'missing')
    return { error: apiError(401, 'UNAUTHENTICATED', 'Not signed in') }
  return { userId: result.user.id }
}

export function favoritesHandlers({ db, route }: MockRuntime) {
  return [
    route('GET', apiPaths.favorites, ({ request }) => {
      const who = collectorId(db, request)
      if ('error' in who) return who.error
      const items = db.read((state) =>
        listFavorites(state, who.userId).map((record) => toSummary(state, record)),
      )
      return contractJson(favoritesResponseSchema, { items })
    }),

    route<{ nftId: string }>('PUT', apiPaths.favorite, ({ request, params }) => {
      const who = collectorId(db, request)
      if ('error' in who) return who.error
      const added = db.write((draft) => addFavorite(draft, who.userId, params.nftId))
      if (!added) return apiError(404, 'NOT_FOUND', `NFT ${params.nftId} not found`)
      return new HttpResponse(null, { status: 204 })
    }),

    route<{ nftId: string }>('DELETE', apiPaths.favorite, ({ request, params }) => {
      const who = collectorId(db, request)
      if ('error' in who) return who.error
      db.write((draft) => removeFavorite(draft, who.userId, params.nftId))
      return new HttpResponse(null, { status: 204 })
    }),
  ]
}
