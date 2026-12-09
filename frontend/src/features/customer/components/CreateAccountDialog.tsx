import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, Plus } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Input,
  Label,
  Select,
} from '@/components/ui'
import { useCreateAccountMutation } from '@/hooks/queries'
import { useAuthStore } from '@/store'
import type { AccountResponse, ApiClientError } from '@/types'

const createAccountSchema = z.object({
  accountHolderName: z
    .string()
    .trim()
    .min(2, 'Account holder name is required.'),
  email: z.string().trim().email('Enter a valid email address.'),
  phone: z
    .string()
    .trim()
    .min(7, 'Enter a valid phone number.'),
  accountType: z.enum(['SAVINGS', 'CURRENT', 'FIXED_DEPOSIT']),
  initialDeposit: z
    .number({ message: 'Enter a numeric deposit amount.' })
    .positive('Initial deposit must be greater than zero.'),
})

type CreateAccountFormValues = z.infer<typeof createAccountSchema>

interface CreateAccountDialogProps {
  onCreated?: (account: AccountResponse) => void
}

export function CreateAccountDialog({ onCreated }: CreateAccountDialogProps) {
  const [open, setOpen] = useState(false)
  const user = useAuthStore((state) => state.user)
  const createMutation = useCreateAccountMutation()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateAccountFormValues>({
    resolver: zodResolver(createAccountSchema),
    defaultValues: {
      accountHolderName: user?.fullName ?? '',
      email: user?.email ?? '',
      phone: '',
      accountType: 'SAVINGS',
      initialDeposit: 1000,
    },
  })

  const onSubmit = async (values: CreateAccountFormValues) => {
    try {
      const created = await createMutation.mutateAsync(values)
      toast.success(
        `Account ${created.accountNumber} created successfully.`,
      )
      setOpen(false)
      reset()
      onCreated?.(created)
    } catch (err) {
      const apiError = err as ApiClientError
      toast.error(apiError.message || 'Failed to create account.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="customer" size="sm">
          <Plus className="h-4 w-4" />
          Open Account
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Open New Bank Account</DialogTitle>
          <DialogDescription>
            Creates a 12-digit banking account via Account Service (
            <code>POST /api/v1/accounts/create</code>).
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="ca-name">Account Holder Name</Label>
            <Input
              id="ca-name"
              hasError={Boolean(errors.accountHolderName)}
              {...register('accountHolderName')}
            />
            {errors.accountHolderName && (
              <p className="text-xs text-[var(--status-critical)]">
                {errors.accountHolderName.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ca-email">Email</Label>
              <Input
                id="ca-email"
                type="email"
                hasError={Boolean(errors.email)}
                {...register('email')}
              />
              {errors.email && (
                <p className="text-xs text-[var(--status-critical)]">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ca-phone">Phone</Label>
              <Input
                id="ca-phone"
                type="tel"
                placeholder="+15550102030"
                hasError={Boolean(errors.phone)}
                {...register('phone')}
              />
              {errors.phone && (
                <p className="text-xs text-[var(--status-critical)]">
                  {errors.phone.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ca-type">Account Type</Label>
              <Select id="ca-type" {...register('accountType')}>
                <option value="SAVINGS">SAVINGS</option>
                <option value="CURRENT">CURRENT</option>
                <option value="FIXED_DEPOSIT">FIXED_DEPOSIT</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ca-deposit">Initial Deposit</Label>
              <Input
                id="ca-deposit"
                type="number"
                step="0.01"
                hasError={Boolean(errors.initialDeposit)}
                {...register('initialDeposit', { valueAsNumber: true })}
              />
              {errors.initialDeposit && (
                <p className="text-xs text-[var(--status-critical)]">
                  {errors.initialDeposit.message}
                </p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="customer"
              disabled={createMutation.isPending}
            >
              {createMutation.isPending && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              Create Account
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
