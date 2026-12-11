/**
 * Bounded context: Wallets (Carteiras).
 *
 * Owns the collector's primary and secondary wallets, their networks and the
 * simulated connection (connect, refuse, disconnect) that checkout relies on.
 */
export { walletKeys, walletsQueryOptions } from './queries'
export {
  useWallets,
  useCreateWallet,
  useUpdateWallet,
  useConnectWallet,
  useDisconnectWallet,
} from './mutations'
export { WalletForm } from './features/wallet-form'
export { WalletCard } from './features/wallet-card'
