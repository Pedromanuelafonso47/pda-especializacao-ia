import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import {
  createWalletRequestSchema,
  WALLET_NETWORKS,
  WALLET_ROLES,
  type CreateWalletRequest,
  type Wallet,
} from '@/contracts/wallets'
import { isApiError } from '@/shared/http'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { useCreateWallet, useUpdateWallet } from '../mutations'

const selectClass = 'rounded-md border bg-background px-3 py-2'

/**
 * Registers a wallet, or edits one when `wallet` is given. Field errors from the
 * API are shown next to their field. Choosing the primary role demotes the other wallet.
 */
export function WalletForm({ wallet, onDone }: { wallet?: Wallet; onDone: () => void }) {
  const create = useCreateWallet()
  const update = useUpdateWallet()
  const form = useForm<CreateWalletRequest>({
    resolver: zodResolver(createWalletRequestSchema),
    defaultValues: {
      label: wallet?.label ?? '',
      address: wallet?.address ?? '',
      network: wallet?.network ?? 'ethereum',
      role: wallet?.role ?? 'secondary',
    },
  })
  const pending = create.isPending || update.isPending
  const errors = form.formState.errors

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      if (wallet) await update.mutateAsync({ walletId: wallet.id, patch: values })
      else await create.mutateAsync(values)
      onDone()
    } catch (error) {
      if (isApiError(error) && error.is('VALIDATION_FAILED')) {
        for (const [field, messages] of Object.entries(error.fieldErrors)) {
          if (field === 'label' || field === 'address' || field === 'network' || field === 'role') {
            form.setError(field, { message: messages[0] })
          }
        }
        return
      }
      if (isApiError(error) && error.is('WALLET_DUPLICATE')) {
        form.setError('address', { message: 'This address is already in your wallets' })
        return
      }
      if (isApiError(error) && error.is('WALLET_LIMIT_REACHED')) {
        form.setError('root', { message: 'You can register at most two wallets.' })
        return
      }
      form.setError('root', { message: 'Could not save the wallet. Try again.' })
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4" aria-busy={pending}>
      {errors.root?.message && (
        <p
          role="alert"
          className="rounded-md border border-destructive/40 px-3 py-2 text-sm text-destructive"
        >
          {errors.root.message}
        </p>
      )}
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${wallet?.id ?? 'new'}-label`}>Name</Label>
        <Input
          id={`${wallet?.id ?? 'new'}-label`}
          aria-invalid={Boolean(errors.label)}
          {...form.register('label')}
        />
        {errors.label && <p className="text-sm text-destructive">{errors.label.message}</p>}
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${wallet?.id ?? 'new'}-address`}>Address</Label>
        <Input
          id={`${wallet?.id ?? 'new'}-address`}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={Boolean(errors.address)}
          {...form.register('address')}
        />
        {errors.address && <p className="text-sm text-destructive">{errors.address.message}</p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${wallet?.id ?? 'new'}-network`}>Network</Label>
          <select
            id={`${wallet?.id ?? 'new'}-network`}
            className={selectClass}
            {...form.register('network')}
          >
            {WALLET_NETWORKS.map((network) => (
              <option key={network} value={network}>
                {network}
              </option>
            ))}
          </select>
          {errors.network && <p className="text-sm text-destructive">{errors.network.message}</p>}
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${wallet?.id ?? 'new'}-role`}>Role</Label>
          <select
            id={`${wallet?.id ?? 'new'}-role`}
            className={selectClass}
            {...form.register('role')}
          >
            {WALLET_ROLES.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>
          <p className="text-xs text-muted-foreground">
            Choosing primary makes the other wallet secondary.
          </p>
          {errors.role && <p className="text-sm text-destructive">{errors.role.message}</p>}
        </div>
      </div>
      <div className="flex gap-3">
        <Button type="submit" disabled={pending}>
          {wallet ? 'Save wallet' : 'Add wallet'}
        </Button>
        <Button type="button" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
