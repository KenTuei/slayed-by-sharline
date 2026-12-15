import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { PageContainer } from '../components/common/PageContainer'
import { StatefulButton } from '../components/ui/StatefulButton'
import { updateCheckoutFieldFromEvent } from './checkout-field-change'
import { useAuth } from '../hooks/useAuth'
import { useCart } from '../hooks/useCart'
import { placeOrder } from '../services/cart'
import type { CustomerOrder, DeliveryDetails } from '../services/cart'
import { CartApiError } from '../services/cart'
import { requestEmailVerification } from '../services/auth'
import { getCheckoutAccountRequirement } from './checkout-requirements'
import { applySavedDeliveryAddress, checkoutFieldMaxLength } from './checkout-addresses'
import { getAddresses } from '../services/customer'
import type { CustomerAddress } from '../services/customer'

const checkoutFields: Array<{
  key: keyof DeliveryDetails
  label: string
  type: 'text' | 'email' | 'tel'
  autocomplete: string
}> = [
  { key: 'customerName', label: 'Full name', type: 'text', autocomplete: 'name' },
  { key: 'customerEmail', label: 'Email address', type: 'email', autocomplete: 'email' },
  { key: 'customerPhone', label: 'Phone number', type: 'tel', autocomplete: 'tel' },
  { key: 'streetAddress', label: 'Street or estate address', type: 'text', autocomplete: 'street-address' },
  { key: 'areaEstate', label: 'Area or estate', type: 'text', autocomplete: 'address-level2' },
  { key: 'buildingOrLandmark', label: 'Building or landmark', type: 'text', autocomplete: 'address-line2' },
]

function formatKes(amount: number) {
  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    maximumFractionDigits: 2,
  }).format(amount)
}

export function CheckoutPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { cart, isLoading, error: cartError, refreshCart } = useCart()
  const restoredDetails = (location.state as { checkoutDetails?: DeliveryDetails } | null)?.checkoutDetails
  const [details, setDetails] = useState<DeliveryDetails>(restoredDetails ?? {
    customerName: user?.fullName ?? '',
    customerEmail: user?.email ?? '',
    customerPhone: user?.phoneNumber ?? '',
    streetAddress: '',
    areaEstate: '',
    buildingOrLandmark: '',
  })
  const [requestError, setRequestError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [order, setOrder] = useState<CustomerOrder | null>(null)
  const [verificationNotice,setVerificationNotice]=useState('')
  const [verificationBusy,setVerificationBusy]=useState(false)
  const [accountRequirement,setAccountRequirement]=useState<string|undefined>()
  const [savedAddresses, setSavedAddresses] = useState<CustomerAddress[]>([])
  const [selectedAddressId, setSelectedAddressId] = useState('')
  const [addressLoadError, setAddressLoadError] = useState('')

  useEffect(() => {
    let active = true
    getAddresses().then((addresses) => {
      if (!active) return
      setSavedAddresses(addresses)
      const preferred = addresses.find((address) => address.isDefault) ?? addresses[0]
      if (preferred && !restoredDetails) {
        setSelectedAddressId(preferred.id)
        setDetails((current) => current.streetAddress || current.areaEstate || current.buildingOrLandmark
          ? current
          : applySavedDeliveryAddress(current, preferred))
      }
    }).catch((failure: unknown) => {
      if (active) setAddressLoadError(failure instanceof Error ? failure.message : 'Saved addresses could not be loaded. You can enter your address manually.')
    })
    return () => { active = false }
  }, [restoredDetails])

  const selectSavedAddress = (addressId: string) => {
    setSelectedAddressId(addressId)
    const address = savedAddresses.find((item) => item.id === addressId)
    if (address) setDetails((current) => applySavedDeliveryAddress(current, address))
  }

  const submitOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsSubmitting(true)
    setRequestError('')
    setAccountRequirement(undefined)
    try {
      const createdOrder = await placeOrder(details)
      setOrder(createdOrder)
      await refreshCart()
    } catch (error: unknown) {
      if(error instanceof CartApiError && ['EMAIL_UNVERIFIED','PHONE_MISSING','PHONE_INVALID'].includes(error.code ?? '')) setAccountRequirement(error.code)
      setRequestError(
        error instanceof Error
          ? error.message
          : 'We could not place your order. Please try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  if (order) {
    return (
      <section className="py-16 sm:py-24">
        <PageContainer>
          <div className="mx-auto max-w-2xl border border-sand/50 bg-white/70 p-8 text-center sm:p-12">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-mocha">
              Order received
            </p>
            <h1 className="mt-4 font-display text-4xl text-brown">
              Thank you, {order.customerName.split(' ')[0]}.
            </h1>
            <p className="mt-5 text-sm leading-6 text-mocha">
              Your order reference is <strong className="text-brown">{order.orderReference}</strong>.
              It is pending confirmation. The delivery fee and final total have
              not been set; no payment has been taken.
            </p>
            <p className="mt-5 text-sm font-semibold text-brown">
              Items subtotal: {formatKes(order.itemSubtotalKes)}
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                to="/account/orders"
                className="inline-flex min-h-11 items-center rounded-full bg-brown px-6 text-sm font-semibold text-cream hover:bg-mocha"
              >
                View my orders
              </Link>
              <Link
                to="/shop"
                className="inline-flex min-h-11 items-center rounded-full border border-brown px-6 text-sm font-semibold text-brown hover:bg-beige/60"
              >
                Continue shopping
              </Link>
            </div>
          </div>
        </PageContainer>
      </section>
    )
  }

  return (
    <section className="py-12 sm:py-16">
      <PageContainer>
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-mocha">
          Nairobi delivery
        </p>
        <h1 className="mt-3 font-display text-4xl text-brown sm:text-5xl">
          Checkout
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-mocha">
          Your order and item prices are validated by the shop. Delivery pricing
          is not yet configured, so the fee and final total will be confirmed
          after your address is reviewed.
        </p>

        {isLoading ? (
          <p role="status" className="py-16 text-center text-sm text-mocha">
            Loading your shopping bag…
          </p>
        ) : !cart || cart.items.length === 0 ? (
          <div className="mt-8 border border-sand/50 bg-white/60 p-6">
            <p className="text-sm text-mocha">
              {cartError ?? 'Your shopping bag is empty.'}
            </p>
            <Link to="/cart" className="mt-4 inline-block text-sm font-semibold underline">
              Return to your bag
            </Link>
          </div>
        ) : !cart.canCheckout ? (
          <div role="alert" className="mt-8 border border-error/30 bg-white/70 p-6 text-sm text-error">
            Please resolve stock or availability issues in your shopping bag before checkout.{' '}
            <Link to="/cart" className="font-semibold underline">
              Review bag
            </Link>
          </div>
        ) : (
          <div className="mt-9 grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
            {accountRequirement && getCheckoutAccountRequirement(accountRequirement) && <div role="alert" className="lg:col-span-2 border border-[#d8c8b6] bg-[#fffaf0] p-5 text-sm text-brown"><p className="font-semibold">{getCheckoutAccountRequirement(accountRequirement)?.title}</p><p className="mt-1 text-[#806b5b]">{requestError}</p>{accountRequirement==='EMAIL_UNVERIFIED' ? <div className="mt-3 flex flex-wrap items-center gap-3"><button type="button" disabled={verificationBusy} onClick={()=>{setVerificationBusy(true);setVerificationNotice('');requestEmailVerification().then(()=>setVerificationNotice('Verification email sent. Open the link, then return here to place your order.')).catch((failure:unknown)=>setVerificationNotice(failure instanceof Error?failure.message:'We could not send the verification email.')).finally(()=>setVerificationBusy(false))}} className="min-h-10 rounded-full bg-brown px-4 font-semibold text-cream disabled:opacity-50">{verificationBusy?'Sending…':getCheckoutAccountRequirement(accountRequirement)?.action}</button>{verificationNotice&&<span role="status">{verificationNotice}</span>}</div> : <button type="button" onClick={()=>navigate('/account/complete-profile',{state:{returnTo:'/checkout',checkoutDetails:details}})} className="mt-3 min-h-10 rounded-full bg-brown px-4 font-semibold text-cream">{getCheckoutAccountRequirement(accountRequirement)?.action}</button>}</div>}
            <form
              className="space-y-5"
              onSubmit={submitOrder}
              aria-busy={isSubmitting}
            >
              <h2 className="font-display text-2xl text-brown">
                Contact and delivery details
              </h2>
              {addressLoadError && <p role="status" className="text-xs text-mocha">{addressLoadError} You can enter your delivery details manually.</p>}
              {savedAddresses.length > 0 && <div>
                <label htmlFor="saved-address" className="text-sm font-medium text-brown">Use a saved address</label>
                <select id="saved-address" value={selectedAddressId} onChange={(event) => selectSavedAddress(event.currentTarget.value)} className="mt-2 block w-full border border-sand/70 bg-white px-4 py-3 text-sm text-brown outline-none focus:border-mocha">
                  <option value="">Enter delivery details manually</option>
                  {savedAddresses.map((address) => <option key={address.id} value={address.id}>{address.label} · {address.areaEstate}</option>)}
                </select>
              </div>}
              {checkoutFields.map((field) => (
                <div key={field.key}>
                  <label
                    htmlFor={field.key}
                    className="text-sm font-medium text-brown"
                  >
                    {field.label}
                  </label>
                  <input
                    id={field.key}
                    name={field.key}
                    type={field.type}
                    autoComplete={field.autocomplete}
                    required
                    maxLength={checkoutFieldMaxLength[field.key]}
                    value={details[field.key]}
                    onChange={(event) =>
                      updateCheckoutFieldFromEvent(field.key, event, setDetails)
                    }
                    className="mt-2 block w-full border border-sand/70 bg-white px-4 py-3 text-sm text-brown outline-none focus:border-mocha"
                  />
                </div>
              ))}

              {requestError && (
                <p role="alert" className="text-sm leading-6 text-error">
                  {requestError}
                </p>
              )}
              <StatefulButton
                type="submit"
                loading={isSubmitting}
                loadingLabel="Placing order…"
                className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-brown px-6 text-sm font-semibold text-cream hover:bg-mocha sm:w-auto"
              >
                Place order
              </StatefulButton>
              <p className="text-xs leading-5 text-mocha">
                Placing an order does not take payment. Ready-stock items are
                reserved until the order is confirmed or cancelled.
              </p>
            </form>

            <aside className="h-fit border border-sand/50 bg-white/60 p-6">
              <h2 className="font-display text-2xl text-brown">Order summary</h2>
              <ul className="mt-5 divide-y divide-sand/40">
                {cart.items.map((item) => (
                  <li key={item.variantId} className="flex justify-between gap-4 py-3 text-sm">
                    <span className="text-brown">
                      {item.productName} × {item.quantity}
                      {item.preorderQuantity > 0 && (
                        <span className="mt-1 block text-xs text-mocha">
                          Includes {item.preorderQuantity} pre-order
                          {item.preorderQuantity === 1 ? '' : ' items'}
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 font-medium text-brown">
                      {item.lineTotalKes === null ? '—' : formatKes(item.lineTotalKes)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex justify-between border-t border-sand/40 pt-4 text-sm">
                <span className="text-mocha">Items subtotal</span>
                <span className="font-semibold text-brown">
                  {formatKes(cart.itemSubtotalKes)}
                </span>
              </div>
              <p className="mt-4 text-xs leading-5 text-mocha">
                Delivery fee: pending address review
                <br />
                Final order total: pending delivery pricing
              </p>
            </aside>
          </div>
        )}
      </PageContainer>
    </section>
  )
}
