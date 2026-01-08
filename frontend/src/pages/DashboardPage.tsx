import { useState, useEffect, FormEvent } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import api from '../services/api'
import type { User, Account, Transaction } from '../types'

function DashboardPage() {
  const navigate = useNavigate()
  const [user, setUser] = useState<User | null>(null)
  const [accounts, setAccounts] = useState<Account[]>([])
  const [recentTransactions, setRecentTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Transfer form state
  const [transferRecipient, setTransferRecipient] = useState('')
  const [transferAmount, setTransferAmount] = useState('')
  const [transferCurrency, setTransferCurrency] = useState<'USD' | 'EUR'>('USD')
  const [transferLoading, setTransferLoading] = useState(false)
  const [transferError, setTransferError] = useState('')
  const [transferSuccess, setTransferSuccess] = useState('')

  // Exchange form state
  const [exchangeAmount, setExchangeAmount] = useState('')
  const [exchangeFrom, setExchangeFrom] = useState<'USD' | 'EUR'>('USD')
  const [exchangeTo, setExchangeTo] = useState<'USD' | 'EUR'>('EUR')
  const [exchangeLoading, setExchangeLoading] = useState(false)
  const [exchangeError, setExchangeError] = useState('')
  const [exchangeSuccess, setExchangeSuccess] = useState('')

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      setError('')

      // Get user info from localStorage
      const userStr = localStorage.getItem('user')
      if (userStr) {
        setUser(JSON.parse(userStr))
      }

      // Fetch accounts
      const accountsResponse = await api.get<Account[]>('/accounts')
      setAccounts(accountsResponse.data)

      // Fetch recent transactions (last 5)
      const transactionsResponse = await api.get<{ transactions: Transaction[] }>('/transactions', {
        params: { limit: 5 }
      })
      setRecentTransactions(transactionsResponse.data.transactions || [])
    } catch (err: any) {
      console.error('Error loading data:', err)
      if (err.response?.status === 401) {
        navigate('/login')
      } else {
        setError('Failed to load data. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('access_token')
    localStorage.removeItem('user')
    navigate('/login')
  }

  const handleTransferSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setTransferError('')
    setTransferSuccess('')
    setTransferLoading(true)

    try {
      await api.post('/transactions/transfer', {
        recipientEmail: transferRecipient,
        amount: parseFloat(transferAmount),
        currency: transferCurrency
      })

      setTransferSuccess(`Successfully transferred ${transferCurrency} ${transferAmount} to ${transferRecipient}`)
      setTransferRecipient('')
      setTransferAmount('')

      // Reload data to show updated balances
      await loadData()

      // Clear success message after 5 seconds
      setTimeout(() => setTransferSuccess(''), 5000)
    } catch (err: any) {
      console.error('Transfer error:', err)
      if (err.response?.data?.message) {
        setTransferError(err.response.data.message)
      } else {
        setTransferError('Transfer failed. Please try again.')
      }
    } finally {
      setTransferLoading(false)
    }
  }

  const handleExchangeSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setExchangeError('')
    setExchangeSuccess('')
    setExchangeLoading(true)

    try {
      const response = await api.post('/transactions/exchange', {
        amount: parseFloat(exchangeAmount),
        sourceCurrency: exchangeFrom,
        targetCurrency: exchangeTo
      })

      const targetAmount = response.data.targetAmount || (parseFloat(exchangeAmount) * 0.92).toFixed(2)
      setExchangeSuccess(`Successfully exchanged ${exchangeFrom} ${exchangeAmount} to ${exchangeTo} ${targetAmount}`)
      setExchangeAmount('')

      // Reload data to show updated balances
      await loadData()

      // Clear success message after 5 seconds
      setTimeout(() => setExchangeSuccess(''), 5000)
    } catch (err: any) {
      console.error('Exchange error:', err)
      if (err.response?.data?.message) {
        setExchangeError(err.response.data.message)
      } else {
        setExchangeError('Exchange failed. Please try again.')
      }
    } finally {
      setExchangeLoading(false)
    }
  }

  const usdAccount = accounts.find(a => a.currency === 'USD')
  const eurAccount = accounts.find(a => a.currency === 'EUR')

  // Calculate target amount for exchange
  const calculateExchangeTarget = () => {
    if (!exchangeAmount || isNaN(parseFloat(exchangeAmount))) return '0.00'
    const rate = exchangeFrom === 'USD' ? 0.92 : 1 / 0.92
    return (parseFloat(exchangeAmount) * rate).toFixed(2)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-lg text-gray-600">Loading...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-bold text-gray-900">Banking Platform</h1>
            </div>
            <div className="flex items-center space-x-4">
              <Link to="/transactions" className="text-sm text-indigo-600 hover:text-indigo-700">
                Transaction History
              </Link>
              <span className="text-sm text-gray-700">{user?.name || user?.email}</span>
              <button onClick={handleLogout} className="text-sm text-indigo-600 hover:text-indigo-700">
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h2>

          {error && (
            <div className="rounded-md bg-red-50 p-4 mb-6">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}

          {/* Balance Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-1">
                    <div className="text-sm font-medium text-gray-500 uppercase tracking-wider">
                      USD Account
                    </div>
                    <div className="mt-1 text-3xl font-semibold text-gray-900 font-mono">
                      ${usdAccount ? parseFloat(usdAccount.balance).toFixed(2) : '0.00'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-1">
                    <div className="text-sm font-medium text-gray-500 uppercase tracking-wider">
                      EUR Account
                    </div>
                    <div className="mt-1 text-3xl font-semibold text-gray-900 font-mono">
                      €{eurAccount ? parseFloat(eurAccount.balance).toFixed(2) : '0.00'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Transfer Form */}
          <div className="bg-white shadow rounded-lg p-6 mb-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Transfer Money</h3>
            {transferSuccess && (
              <div className="rounded-md bg-green-50 p-4 mb-4">
                <p className="text-sm text-green-800">{transferSuccess}</p>
              </div>
            )}
            {transferError && (
              <div className="rounded-md bg-red-50 p-4 mb-4">
                <p className="text-sm text-red-800">{transferError}</p>
              </div>
            )}
            <form onSubmit={handleTransferSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="recipientEmail" className="block text-sm font-medium text-gray-700">
                    Recipient Email
                  </label>
                  <input
                    type="email"
                    id="recipientEmail"
                    name="recipientEmail"
                    value={transferRecipient}
                    onChange={(e) => setTransferRecipient(e.target.value)}
                    required
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    placeholder="user2@example.com"
                    disabled={transferLoading}
                  />
                </div>
                <div>
                  <label htmlFor="transferAmount" className="block text-sm font-medium text-gray-700">
                    Amount
                  </label>
                  <input
                    type="number"
                    id="transferAmount"
                    name="amount"
                    value={transferAmount}
                    onChange={(e) => setTransferAmount(e.target.value)}
                    required
                    step="0.01"
                    min="0.01"
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    placeholder="10.00"
                    disabled={transferLoading}
                  />
                </div>
                <div>
                  <label htmlFor="transferCurrency" className="block text-sm font-medium text-gray-700">
                    Currency
                  </label>
                  <select
                    id="transferCurrency"
                    name="currency"
                    value={transferCurrency}
                    onChange={(e) => setTransferCurrency(e.target.value as 'USD' | 'EUR')}
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    disabled={transferLoading}
                  >
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                  </select>
                </div>
              </div>
              <div>
                <button
                  type="submit"
                  disabled={transferLoading}
                  className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-indigo-400 disabled:cursor-not-allowed"
                >
                  {transferLoading ? 'Processing...' : 'Transfer'}
                </button>
              </div>
            </form>
          </div>

          {/* Exchange Form */}
          <div className="bg-white shadow rounded-lg p-6 mb-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Exchange Currency</h3>
            {exchangeSuccess && (
              <div className="rounded-md bg-green-50 p-4 mb-4">
                <p className="text-sm text-green-800">{exchangeSuccess}</p>
              </div>
            )}
            {exchangeError && (
              <div className="rounded-md bg-red-50 p-4 mb-4">
                <p className="text-sm text-red-800">{exchangeError}</p>
              </div>
            )}
            <form onSubmit={handleExchangeSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="exchangeFrom" className="block text-sm font-medium text-gray-700">
                    From
                  </label>
                  <select
                    id="exchangeFrom"
                    value={exchangeFrom}
                    onChange={(e) => {
                      const newFrom = e.target.value as 'USD' | 'EUR'
                      setExchangeFrom(newFrom)
                      setExchangeTo(newFrom === 'USD' ? 'EUR' : 'USD')
                    }}
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    disabled={exchangeLoading}
                  >
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="exchangeAmount" className="block text-sm font-medium text-gray-700">
                    Amount
                  </label>
                  <input
                    type="number"
                    id="exchangeAmount"
                    name="amount"
                    value={exchangeAmount}
                    onChange={(e) => setExchangeAmount(e.target.value)}
                    required
                    step="0.01"
                    min="0.01"
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    placeholder="100.00"
                    disabled={exchangeLoading}
                  />
                </div>
                <div>
                  <label htmlFor="exchangeTo" className="block text-sm font-medium text-gray-700">
                    To (≈{calculateExchangeTarget()})
                  </label>
                  <select
                    id="exchangeTo"
                    value={exchangeTo}
                    disabled
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 bg-gray-100 sm:text-sm"
                  >
                    <option value={exchangeTo}>{exchangeTo}</option>
                  </select>
                </div>
              </div>
              <div className="text-sm text-gray-500">
                Exchange rate: 1 USD = 0.92 EUR
              </div>
              <div>
                <button
                  type="submit"
                  disabled={exchangeLoading}
                  className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-indigo-400 disabled:cursor-not-allowed"
                >
                  {exchangeLoading ? 'Processing...' : 'Exchange'}
                </button>
              </div>
            </form>
          </div>

          {/* Recent Transactions */}
          <div className="bg-white shadow rounded-lg p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Recent Transactions</h3>
            {recentTransactions.length === 0 ? (
              <p className="text-gray-500 text-center py-4">No transactions yet</p>
            ) : (
              <div className="space-y-3">
                {recentTransactions.map((tx) => (
                  <div key={tx.id} className="border-b border-gray-200 pb-3 last:border-b-0">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          tx.type === 'transfer' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                        }`}>
                          {tx.type}
                        </span>
                        <p className="text-sm text-gray-900 mt-1">
                          {tx.sourceCurrency} {parseFloat(tx.sourceAmount).toFixed(2)}
                          {tx.type === 'exchange' && ` → ${tx.targetCurrency} ${parseFloat(tx.targetAmount).toFixed(2)}`}
                        </p>
                      </div>
                      <div className="text-sm text-gray-500">
                        {new Date(tx.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-4">
              <Link to="/transactions" className="text-sm text-indigo-600 hover:text-indigo-700">
                View all transactions →
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

export default DashboardPage
