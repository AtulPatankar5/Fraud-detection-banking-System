export interface CreatePaymentRequest {
  accountNumber: string
  amount: number
  description?: string
}

export interface PaymentOrderResponse {
  paymentId: string
  razorPayOrderId: string
  amount: number
  currency: string
  status: string
  razorpayKeyId: string
}

export interface PaymentRecord {
  id: string
  paymentId: string
  accountNumber: string
  provider: 'RAZORPAY'
  amount: number
  currency: string
  status: 'CREATED' | 'CAPTURED' | 'FAILED' | 'PENDING'
  reference: string
  createdAt: string
}
