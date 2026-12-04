import { useEffect, useState } from 'react'
import { PageContainer } from '../components/common/PageContainer'
import { getAdminCustomers } from '../services/admin'
import type { AdminCustomer } from '../services/admin'

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-KE', {
    dateStyle: 'medium',
  }).format(new Date(value))
}

export function AdminCustomersPage() {
  const [customers, setCustomers] = useState<AdminCustomer[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const loadCustomers = async () => {
    setIsLoading(true)
    setError('')
    try {
      setCustomers(await getAdminCustomers())
    } catch (loadError: unknown) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'We could not load customer accounts.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    getAdminCustomers()
      .then((currentCustomers) => {
        if (active) setCustomers(currentCustomers)
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : 'We could not load customer accounts.',
          )
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  return (
    <section className="py-10 sm:px-6 sm:py-12">
      <PageContainer>
        <div className="border-b border-sand/50 pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-mocha">
            Customer accounts
          </p>
          <h1 className="mt-3 font-display text-3xl text-brown sm:text-4xl">
            Customers
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-mocha">
            Registered customer contact details and account status.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-6 flex flex-wrap items-center justify-between gap-4 border border-error/30 bg-white/70 p-4 text-sm text-error"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void loadCustomers()}
              className="font-semibold underline"
            >
              Try again
            </button>
          </div>
        )}

        {isLoading ? (
          <p role="status" className="py-16 text-center text-sm text-mocha">
            Loading customer accounts…
          </p>
        ) : customers.length === 0 ? (
          <div className="mt-8 border border-sand/50 bg-white/60 p-8 text-center">
            <h2 className="font-display text-2xl text-brown">
              No registered customers yet
            </h2>
            <p className="mt-3 text-sm text-mocha">
              Customer accounts will appear here after registration.
            </p>
          </div>
        ) : (
          <div className="mt-8 overflow-x-auto border border-sand/50 bg-white/60">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead className="border-b border-sand/50 text-xs uppercase tracking-wider text-mocha">
                <tr>
                  <th scope="col" className="px-5 py-4 font-semibold">
                    Customer
                  </th>
                  <th scope="col" className="px-5 py-4 font-semibold">
                    Registered
                  </th>
                  <th scope="col" className="px-5 py-4 font-semibold">
                    Account status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/40">
                {customers.map((customer) => (
                  <tr key={customer.id}>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-brown">
                        {customer.fullName}
                      </p>
                      <p className="mt-1 break-all text-mocha">
                        {customer.email}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-mocha">
                      {formatDate(customer.registeredAt)}
                    </td>
                    <td className="px-5 py-4">
                      <span className="font-medium text-brown">
                        {customer.enabled ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="mt-6 border-l-2 border-mocha/50 pl-4 text-sm leading-6 text-mocha">
          Customer accounts are view-only here. Orders and delivery details are
          handled in the order workflow; account changes are not available yet.
        </p>
      </PageContainer>
    </section>
  )
}
