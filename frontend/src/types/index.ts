export interface User {
  id: string
  email: string
  name: string
}

export interface Account {
  id: string
  userId: string
  currency: 'USD' | 'EUR'
  balance: string
  createdAt: string
  updatedAt: string
}

export interface Transaction {
  id: string
  type: 'transfer' | 'exchange'
  userId: string
  sourceAccountId: string
  targetAccountId: string
  sourceCurrency: 'USD' | 'EUR'
  targetCurrency: 'USD' | 'EUR'
  sourceAmount: string
  targetAmount: string
  exchangeRate: string | null
  metadata: Record<string, any> | null
  createdAt: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  access_token: string
  user: User
}

export interface TransferRequest {
  sourceAccountId: string
  targetAccountId: string
  amount: string
  currency: 'USD' | 'EUR'
}

export interface ExchangeRequest {
  sourceAccountId: string
  targetAccountId: string
  amount: string
  sourceCurrency: 'USD' | 'EUR'
  targetCurrency: 'USD' | 'EUR'
}
