import { createFileRoute } from '@tanstack/react-router'
import { CartPage } from './-cart/cart-page'

export const Route = createFileRoute('/cart')({
  head: () => ({ meta: [{ title: 'Cart · NFT Marketplace' }] }),
  component: () => (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-bold">Your cart</h1>
      <CartPage />
    </div>
  ),
})
