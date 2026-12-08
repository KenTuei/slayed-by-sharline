import type { CustomerOrder } from '../../services/cart'

const stages: Array<{ status: Exclude<CustomerOrder['status'], 'CANCELLED'>; label: string }> = [
  { status: 'PENDING_CONFIRMATION', label: 'Order received' },
  { status: 'CONFIRMED', label: 'Confirmed' },
  { status: 'PROCESSING', label: 'Being prepared' },
  { status: 'READY_FOR_DISPATCH', label: 'Ready for dispatch' },
  { status: 'OUT_FOR_DELIVERY', label: 'Out for delivery' },
  { status: 'DELIVERED', label: 'Delivered' },
]

export function OrderTimeline({ status }: { status: CustomerOrder['status'] }) {
  if (status === 'CANCELLED') return <p className="mt-4 border-l-2 border-error/60 pl-3 text-sm text-error">This order was cancelled.</p>
  const currentIndex = stages.findIndex((stage) => stage.status === status)
  return (
    <ol aria-label="Order fulfilment progress" className="mt-5 grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3 lg:grid-cols-6">
      {stages.map((stage, index) => {
        const complete = index <= currentIndex
        const current = index === currentIndex
        return (
          <li key={stage.status} aria-current={current ? 'step' : undefined} className="relative flex flex-col gap-2 pt-7 text-xs lg:pt-0">
            <span aria-hidden="true" className={`absolute left-0 top-0 grid size-5 shrink-0 place-items-center rounded-full border text-[0.6rem] lg:static ${complete ? 'border-brown bg-brown text-cream' : 'border-sand bg-cream text-mocha'}`}>{complete ? '✓' : index + 1}</span>
            {index < stages.length - 1 && <span aria-hidden="true" className={`absolute left-6 top-2.5 hidden h-px w-[calc(100%-1.5rem)] lg:block ${index < currentIndex ? 'bg-brown' : 'bg-sand/70'}`} />}
            <span className={current ? 'font-semibold text-brown' : complete ? 'text-mocha' : 'text-mocha/70'}>{stage.label}{current && <span className="sr-only">, current status</span>}</span>
          </li>
        )
      })}
    </ol>
  )
}
