import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CreateWalletRequest, UpdateWalletRequest, WalletNetwork } from '@/contracts/wallets'
import { sessionQueryOptions } from '@/modules/identity'
import { connectWallet, createWallet, disconnectWallet, updateWallet } from './api'
import { walletKeys, walletsQueryOptions } from './queries'

function useCollectorId(): string {
  const session = useQuery(sessionQueryOptions)
  return session.data?.user.id ?? ''
}

/** The signed-in collector's wallets. Only runs once there is a session. */
export function useWallets() {
  const userId = useCollectorId()
  return useQuery({ ...walletsQueryOptions(userId), enabled: userId !== '' })
}

/**
 * Wallet changes are server-authoritative (roles, limits, connection), so the
 * list is refetched once each change settles instead of being guessed locally.
 */
function useWalletCommand<Input, Output>(run: (input: Input) => Promise<Output>) {
  const queryClient = useQueryClient()
  const userId = useCollectorId()
  return useMutation({
    mutationFn: run,
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: walletKeys.list(userId) })
    },
  })
}

export function useCreateWallet() {
  return useWalletCommand((input: CreateWalletRequest) => createWallet(input))
}

export function useUpdateWallet() {
  return useWalletCommand(({ walletId, patch }: { walletId: string; patch: UpdateWalletRequest }) =>
    updateWallet(walletId, patch),
  )
}

export function useConnectWallet() {
  return useWalletCommand(({ walletId, network }: { walletId: string; network: WalletNetwork }) =>
    connectWallet(walletId, network),
  )
}

export function useDisconnectWallet() {
  return useWalletCommand((walletId: string) => disconnectWallet(walletId))
}
