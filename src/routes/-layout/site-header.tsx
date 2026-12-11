import { Link } from '@tanstack/react-router'
import { Store } from 'lucide-react'
import { SessionMenu } from '@/modules/identity'
import { useRealtimeStatus, type RealtimeStatus } from '@/shared/realtime'
import { cn } from '@/shared/lib/utils'

const STATUS_LABEL: Record<RealtimeStatus, string> = {
  idle: 'Offline',
  connecting: 'Connecting…',
  connected: 'Live',
  reconnecting: 'Reconnecting…',
}

function RealtimeIndicator() {
  const status = useRealtimeStatus()
  return (
    <p
      role="status"
      data-testid="realtime-status"
      data-status={status}
      className="flex items-center gap-2 font-mono text-xs text-muted-foreground"
    >
      <span
        aria-hidden="true"
        className={cn(
          'size-2 rounded-full',
          status === 'connected' ? 'bg-success' : 'bg-muted-foreground',
        )}
      />
      {STATUS_LABEL[status]}
    </p>
  )
}

const navLinkClass =
  'rounded-md px-3 py-2 text-sm font-semibold hover:bg-card data-[status=active]:text-primary'

export function SiteHeader() {
  return (
    <header className="border-b border-border/40">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-8">
        <Link to="/" className="flex items-center gap-3 font-mono text-lg font-bold">
          <Store aria-hidden="true" className="size-7 text-primary" />
          NFT Marketplace
        </Link>
        <div className="flex min-w-0 flex-wrap items-center justify-end gap-x-4 gap-y-2">
          <RealtimeIndicator />
          <nav aria-label="Main">
            <ul className="flex flex-wrap items-center justify-end gap-1">
              <li>
                <Link
                  to="/"
                  className={navLinkClass}
                  activeOptions={{ exact: true, includeSearch: false }}
                >
                  Marketplace
                </Link>
              </li>
              <li>
                <Link to="/cart" className={navLinkClass}>
                  Cart
                </Link>
              </li>
              <li>
                <SessionMenu />
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </header>
  )
}
