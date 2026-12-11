import { useState } from 'react'
import { useWallets, WalletCard, WalletForm } from '@/modules/wallets'
import { Button } from '@/shared/ui/button'

const MAX_WALLETS = 2

export function WalletsPage() {
  const wallets = useWallets()
  const [adding, setAdding] = useState(false)

  if (wallets.isPending) return <p className="text-muted-foreground">Loading your wallets…</p>
  if (wallets.isError)
    return (
      <p role="alert" className="text-destructive">
        Could not load your wallets.
      </p>
    )

  const items = wallets.data
  const full = items.length >= MAX_WALLETS
  return (
    <div className="flex flex-col gap-6">
      {items.length === 0 && <p className="text-muted-foreground">You have no wallets yet.</p>}
      <ul className="grid gap-4 md:grid-cols-2" aria-label="Your wallets">
        {items.map((wallet) => (
          <li key={wallet.id}>
            <WalletCard wallet={wallet} />
          </li>
        ))}
      </ul>
      {adding ? (
        <section aria-labelledby="add-wallet-heading" className="max-w-xl rounded-lg border p-4">
          <h2 id="add-wallet-heading" className="mb-4 font-semibold">
            Add a wallet
          </h2>
          <WalletForm onDone={() => setAdding(false)} />
        </section>
      ) : (
        <div>
          {full ? (
            <p className="text-sm text-muted-foreground">
              You have two wallets, the maximum. Edit one to change it.
            </p>
          ) : (
            <Button onClick={() => setAdding(true)}>Add wallet</Button>
          )}
        </div>
      )}
    </div>
  )
}
