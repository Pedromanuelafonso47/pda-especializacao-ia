import { queryOptions } from '@tanstack/react-query'
import { fetchFavorites } from './api'

/** Favorites are private: the key carries the collector, so accounts never share a cache entry. */
export const favoritesKeys = {
  list: (userId: string) => ['private', userId, 'favorites'] as const,
}

export const favoritesQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: favoritesKeys.list(userId),
    queryFn: ({ signal }) => fetchFavorites(signal).then((response) => response.items),
    staleTime: 60_000,
  })
