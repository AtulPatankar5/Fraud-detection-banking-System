import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { TransactionStatusBadge } from '@/components/common'
import { OtpVerificationCard } from '@/features/customer/components/OtpVerificationCard'
import { CustomerTransferPage } from '@/features/customer/pages/CustomerTransferPage'
import { transactionApi } from '@/services/api'
import { useAuthStore, useWorkspaceStore } from '@/store'
import type { TransactionResponse } from '@/types'

function wrap(ui: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  )
}

const SAMPLE_PENDING_OTP_TX: TransactionResponse = {
  id: 'tx-999-abc',
  senderAccountNumber: '123456789012',
  receiverAccountNumber: '987654321098',
  amount: 2500,
  type: 'TRANSFER',
  status: 'PENDING_VERIFICATION',
  description: 'Vendor settlement',
  failureReason: null,
  referenceNumber: 'REF-1001',
  createdAt: '2026-12-08T10:00:00',
  completedAt: null,
}

describe('Transfer Flow, OTP Verification, and Transaction Statuses', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    useAuthStore.getState().setLoginSession(
      {
        accessToken: 'jwt-customer',
        refreshToken: 'refresh-customer',
        tokenType: 'Bearer',
        expiresIn: 900,
        userId: 10,
        fullName: 'Casey Customer',
        email: 'casey@example.com',
        role: 'USER',
      },
      false,
    )
    useWorkspaceStore.setState({
      knownAccountNumbers: {},
      knownReportIds: {},
      activeAccountNumber: null,
    })
  })

  it('renders semantic badges for all 6 backend transaction statuses', () => {
    wrap(
      <div>
        <TransactionStatusBadge status="PENDING" />
        <TransactionStatusBadge status="PROCESSING" />
        <TransactionStatusBadge status="PENDING_VERIFICATION" />
        <TransactionStatusBadge status="COMPLETED" />
        <TransactionStatusBadge status="FAILED" />
        <TransactionStatusBadge status="FLAGGED" />
      </div>,
    )

    expect(screen.getByText('Pending')).toBeInTheDocument()
    expect(screen.getByText('Processing')).toBeInTheDocument()
    expect(screen.getByText('OTP Required')).toBeInTheDocument()
    expect(screen.getByText('Completed')).toBeInTheDocument()
    expect(screen.getByText('Failed')).toBeInTheDocument()
    expect(screen.getByText('Flagged')).toBeInTheDocument()
  })

  it('validates sender !== receiver and submits multi-step transfer to transactionApi', async () => {
    const user = userEvent.setup()
    const transferSpy = vi
      .spyOn(transactionApi, 'initiateTransfer')
      .mockResolvedValue({
        ...SAMPLE_PENDING_OTP_TX,
        status: 'PROCESSING',
      })
    vi.spyOn(transactionApi, 'getTransaction').mockResolvedValue({
      ...SAMPLE_PENDING_OTP_TX,
      status: 'PENDING_VERIFICATION',
    })

    wrap(<CustomerTransferPage />)

    await user.type(
      screen.getByLabelText(/sender account number/i),
      '123456789012',
    )
    await user.type(
      screen.getByLabelText(/receiver account number/i),
      '123456789012',
    )
    await user.click(screen.getByRole('button', { name: /review transfer/i }))

    expect(
      await screen.findByText(
        'Sender and receiver accounts must be different.',
      ),
    ).toBeInTheDocument()

    const receiverInput = screen.getByLabelText(/receiver account number/i)
    await user.clear(receiverInput)
    await user.type(receiverInput, '987654321098')

    await user.click(screen.getByRole('button', { name: /review transfer/i }))
    expect(
      await screen.findByText(/review & confirm transfer/i),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /confirm & submit/i }))

    await waitFor(() => {
      expect(transferSpy).toHaveBeenCalledTimes(1)
    })
  })

  it('validates 6-digit OTP and completes verification on valid submission', async () => {
    const user = userEvent.setup()
    const onUpdated = vi.fn()
    const verifySpy = vi.spyOn(transactionApi, 'verifyOtp').mockResolvedValue({
      ...SAMPLE_PENDING_OTP_TX,
      status: 'COMPLETED',
    })

    wrap(
      <OtpVerificationCard
        transaction={SAMPLE_PENDING_OTP_TX}
        onUpdated={onUpdated}
      />,
    )

    await user.type(screen.getByLabelText(/6-digit verification code/i), '123')
    await user.click(
      screen.getByRole('button', { name: /verify & complete transfer/i }),
    )
    expect(
      await screen.findByText('Enter the 6-digit numeric verification code.'),
    ).toBeInTheDocument()

    const otpInput = screen.getByLabelText(/6-digit verification code/i)
    await user.clear(otpInput)
    await user.type(otpInput, '482910')
    await user.click(
      screen.getByRole('button', { name: /verify & complete transfer/i }),
    )

    await waitFor(() => {
      expect(verifySpy).toHaveBeenCalledWith('tx-999-abc', '482910')
      expect(onUpdated).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'COMPLETED' }),
      )
    })
  })
})
