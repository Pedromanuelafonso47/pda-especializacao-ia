import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { Button } from '@/shared/ui/button'
import { sessionQueryOptions } from '../queries'
import { useLogOut } from '../mutations'

/** Header control: "Sign in" for visitors, the name and "Sign out" for collectors. */
export function SessionMenu() {
  const { data: session } = useQuery(sessionQueryOptions)
  const logOut = useLogOut()
  const navigate = useNavigate()

  if (!session) {
    return (
      <Link to="/login" className="rounded-md px-3 py-2 text-sm font-semibold hover:bg-card">
        Sign in
      </Link>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <span className="max-w-[10rem] truncate text-sm font-semibold" title={session.user.name}>
        {session.user.name}
      </span>
      <Button
        variant="outline"
        size="sm"
        disabled={logOut.isPending}
        onClick={() => logOut.mutate(undefined, { onSettled: () => navigate({ to: '/' }) })}
      >
        Sign out
      </Button>
    </div>
  )
}
