import { HttpResponse } from 'msw'
import { apiPaths } from '@/contracts/http'
import { favoritesResponseSchema } from '@/contracts/favorites'
import type { MockRuntime } from '../../runtime'
import { apiError, contractJson } from '../../network/responses'
import { requireCollector } from '../identity/handlers'
import { toSummary } from '../catalog/service'
import { addFavorite, listFavorites, removeFavorite } from './service'

export function favoritesHandlers({ db, route }: MockRuntime) {
  return [
    route('GET', apiPaths.favorites, ({ request }) => {
      const who = requireCollector(db, request)
      if ('error' in who) return who.error
      const items = db.read((state) =>
        listFavorites(state, who.userId).map((record) => toSummary(state, record)),
      )
      return contractJson(favoritesResponseSchema, { items })
    }),

    route<{ nftId: string }>('PUT', apiPaths.favorite, ({ request, params }) => {
      const who = requireCollector(db, request)
      if ('error' in who) return who.error
      const added = db.write((draft) => addFavorite(draft, who.userId, params.nftId))
      if (!added) return apiError(404, 'NOT_FOUND', `NFT ${params.nftId} not found`)
      return new HttpResponse(null, { status: 204 })
    }),

    route<{ nftId: string }>('DELETE', apiPaths.favorite, ({ request, params }) => {
      const who = requireCollector(db, request)
      if ('error' in who) return who.error
      db.write((draft) => removeFavorite(draft, who.userId, params.nftId))
      return new HttpResponse(null, { status: 204 })
    }),
  ]
}
