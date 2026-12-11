import { useQueryClient } from '@tanstack/react-query'
import { useLocation, useNavigate } from '@tanstack/react-router'
import type { NftSummary } from '@/contracts/catalog'
import { sessionQueryOptions } from '@/modules/identity'
import { useAnnounce } from '@/shared/a11y'
import { Button } from '@/shared/ui/button'
import { useFavorites, useToggleFavorite } from '../mutations'

/**
 * Favorite toggle. Visitors are sent to sign in and brought back here.
 * The state is conveyed with aria-pressed and announced, not only by colour.
 * The button is never disabled while data loads: a click waits for the session
 * instead, so it is neither lost nor taken for a visitor's.
 */
export function FavoriteButton({ nft }: { nft: NftSummary }) {
  const { favorites } = useFavorites()
  const toggle = useToggleFavorite(nft)
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const location = useLocation()
  const announce = useAnnounce()

  const isFavorite = favorites?.some((item) => item.id === nft.id) ?? false

  const onClick = async () => {
    const session = await queryClient.fetchQuery(sessionQueryOptions)
    if (!session) {
      void navigate({ to: '/login', search: { redirect: location.href } })
      return
    }
    const next = !isFavorite
    toggle.mutate(
      { next, userId: session.user.id },
      { onSuccess: () => announce(next ? 'Added to favorites' : 'Removed from favorites') },
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <Button
        type="button"
        variant={isFavorite ? 'default' : 'outline'}
        aria-pressed={isFavorite}
        disabled={toggle.isPending}
        onClick={() => void onClick()}
        className="self-start"
      >
        Favorite
      </Button>
      {toggle.isError && (
        <p role="alert" className="text-sm text-destructive">
          Could not update favorites. Try again.
        </p>
      )}
    </div>
  )
}
