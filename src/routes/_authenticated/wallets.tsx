import { createFileRoute } from '@tanstack/react-router'
import { WalletsPage } from '../-wallets/wallets-page'

export const Route = createFileRoute('/_authenticated/wallets')({
  head: () => ({ meta: [{ title: 'Wallets · NFT Marketplace' }] }),
  component: () => (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-bold">Wallets</h1>
      <WalletsPage />
    </div>
  ),
})
