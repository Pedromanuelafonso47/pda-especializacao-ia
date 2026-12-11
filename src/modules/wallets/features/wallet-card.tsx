import { useState } from 'react'
import { WALLET_NETWORKS, type Wallet, type WalletNetwork } from '@/contracts/wallets'
import { isApiError } from '@/shared/http'
import { useAnnounce } from '@/shared/a11y'
import { Button } from '@/shared/ui/button'
import { useConnectWallet, useDisconnectWallet } from '../mutations'
import { WalletForm } from './wallet-form'

/** One wallet: role, network and connection, with connect, disconnect and edit. */
export function WalletCard({ wallet }: { wallet: Wallet }) {
  const [editing, setEditing] = useState(false)
  const [network, setNetwork] = useState<WalletNetwork>(wallet.network)
  const connect = useConnectWallet()
  const disconnect = useDisconnectWallet()
  const announce = useAnnounce()
  const connected = wallet.connection === 'connected'

  if (editing) {
    return (
      <section aria-label={`Edit ${wallet.label}`} className="rounded-lg border p-4">
        <WalletForm wallet={wallet} onDone={() => setEditing(false)} />
      </section>
    )
  }

  const connectError = connect.error
  const message = connectError
    ? isApiError(connectError) && connectError.is('WALLET_REJECTED')
      ? 'The wallet refused the connection. Try again.'
      : isApiError(connectError) && connectError.is('VALIDATION_FAILED')
        ? 'The wallet is on another network. Choose its network.'
        : 'Could not connect. Try again.'
    : null

  return (
    <section aria-label={wallet.label} className="flex flex-col gap-4 rounded-lg border p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold">{wallet.label}</p>
          <p className="text-sm text-muted-foreground capitalize">
            {wallet.role} · {wallet.network}
          </p>
          <p className="font-mono text-xs break-all text-muted-foreground">{wallet.address}</p>
        </div>
        <span
          role="status"
          className={
            connected
              ? 'text-sm text-emerald-600 dark:text-emerald-400'
              : 'text-sm text-muted-foreground'
          }
        >
          {connected ? 'Connected' : 'Not connected'}
        </span>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        {connected ? (
          <Button
            variant="outline"
            disabled={disconnect.isPending}
            onClick={() =>
              disconnect.mutate(wallet.id, {
                onSuccess: () => announce(`${wallet.label} disconnected`),
              })
            }
          >
            Disconnect
          </Button>
        ) : (
          <>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium">Network</span>
              <select
                className="rounded-md border bg-background px-3 py-2"
                value={network}
                onChange={(event) => setNetwork(event.target.value as WalletNetwork)}
              >
                {WALLET_NETWORKS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
            <Button
              disabled={connect.isPending}
              onClick={() =>
                connect.mutate(
                  { walletId: wallet.id, network },
                  { onSuccess: () => announce(`${wallet.label} connected`) },
                )
              }
            >
              {connect.isPending ? 'Connecting…' : 'Connect'}
            </Button>
          </>
        )}
        <Button variant="ghost" onClick={() => setEditing(true)}>
          Edit
        </Button>
      </div>
      {message && (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      )}
    </section>
  )
}
