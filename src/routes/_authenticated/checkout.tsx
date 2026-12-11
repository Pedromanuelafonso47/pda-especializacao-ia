import { createFileRoute } from '@tanstack/react-router'
import { CheckoutPage } from '../-checkout/checkout-page'

export const Route = createFileRoute('/_authenticated/checkout')({
  head: () => ({ meta: [{ title: 'Checkout · NFT Marketplace' }] }),
  component: () => (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-bold">Checkout</h1>
      <CheckoutPage />
    </div>
  ),
})
