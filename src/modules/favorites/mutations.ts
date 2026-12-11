import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { NftSummary } from '@/contracts/catalog'
import { sessionQueryOptions } from '@/modules/identity'
import { deleteFavorite, putFavorite } from './api'
import { favoritesKeys, favoritesQueryOptions } from './queries'

/** The collector's favorites, or an empty state for visitors. */
export function useFavorites() {
  const session = useQuery(sessionQueryOptions)
  const userId = session.data?.user.id ?? null
  const list = useQuery({
    ...favoritesQueryOptions(userId ?? 'visitor'),
    enabled: userId !== null,
  })
  return { userId, favorites: list.data }
}

type ToggleInput = { next: boolean; userId: string }

/**
 * Toggles one NFT for one collector. The change is shown at once (optimistic),
 * restored if the server refuses it, and the list is refetched when it settles.
 * The user id travels with each call, so a click never depends on render timing.
 */
export function useToggleFavorite(nft: NftSummary) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ next }: ToggleInput) => (next ? putFavorite(nft.id) : deleteFavorite(nft.id)),
    onMutate: async ({ next, userId }: ToggleInput) => {
      const key = favoritesKeys.list(userId)
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<NftSummary[]>(key)
      if (previous) {
        const without = previous.filter((item) => item.id !== nft.id)
        queryClient.setQueryData<NftSummary[]>(key, next ? [nft, ...without] : without)
      }
      return { key, previous }
    },
    onError: (_error, _input, context) => {
      if (context?.previous) queryClient.setQueryData(context.key, context.previous)
    },
    onSettled: (_data, _error, { userId }) => {
      void queryClient.invalidateQueries({ queryKey: favoritesKeys.list(userId) })
    },
  })
}
