import { useEffect, useState, type FormEvent } from 'react'
import { PageContainer } from '../components/common/PageContainer'
import { AdminPageHeader } from '../components/admin/AdminPageHeader'
import { createOperationsIssue, getOperationsIssues, getOperationsOrders, updateOperationsIssue, type OperationsIssue } from '../services/operations'
import type { CustomerOrder } from '../services/cart'

export function OperationsIssuesPage() {
  const [issues, setIssues] = useState<OperationsIssue[]>([])
  const [orders, setOrders] = useState<CustomerOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const load = () => Promise.all([getOperationsIssues(), getOperationsOrders()])
    .then(([nextIssues, nextOrders]) => { setIssues(nextIssues); setOrders(nextOrders) })
    .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Follow-ups could not be loaded.'))
    .finally(() => setLoading(false))
  useEffect(() => { void load() }, [])
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    setBusy(true); setError('')
    try {
      const issue = await createOperationsIssue({ orderReference: String(data.get('orderReference')) || null, title: String(data.get('title')), details: String(data.get('details')) })
      setIssues(current => [issue, ...current]); form.reset()
    } catch (e) { setError(e instanceof Error ? e.message : 'Follow-up was not saved.') }
    finally { setBusy(false) }
  }
  const toggle = async (issue: OperationsIssue) => {
    setBusy(true)
    try { const updated = await updateOperationsIssue(issue.id, issue.status !== 'OPEN'); setIssues(current => current.map(item => item.id === issue.id ? updated : item)) }
    catch (e) { setError(e instanceof Error ? e.message : 'Status was not updated.') }
    finally { setBusy(false) }
  }
  return <section className="py-8 sm:px-5"><PageContainer><AdminPageHeader eyebrow="Customer service" title="Issues & follow-ups" description="Record fulfilment concerns against real orders, track resolution, and retain staff accountability." />
    {error && <p role="alert" className="mt-4 rounded bg-red-50 p-3 text-sm text-red-900">{error}</p>}
    <form onSubmit={event => void submit(event)} className="mt-5 grid gap-3 rounded-xl border border-[#e6d9d1] bg-white p-4 sm:grid-cols-3">
      <label className="text-sm">Order (optional)<select name="orderReference" className="mt-1 min-h-10 w-full rounded border px-2"><option value="">No linked order</option>{orders.map(order => <option key={order.orderReference} value={order.orderReference}>{order.orderReference}</option>)}</select></label>
      <label className="text-sm">Issue title<input name="title" required maxLength={180} className="mt-1 min-h-10 w-full rounded border px-3" /></label>
      <label className="text-sm">Details<textarea name="details" required maxLength={2000} rows={2} className="mt-1 w-full rounded border px-3 py-2" /></label>
      <button disabled={busy} className="min-h-10 w-fit rounded bg-[#38271f] px-4 text-sm font-semibold text-white">Record follow-up</button>
    </form>
    {loading ? <p role="status" className="py-8">Loading follow-ups…</p> : <div className="mt-5 space-y-3">{issues.map(issue => <article key={issue.id} className="rounded-xl border border-[#e6d9d1] bg-white p-4"><div className="flex flex-wrap justify-between gap-3"><h2 className="font-semibold">{issue.title}</h2><button disabled={busy} onClick={() => void toggle(issue)} className="rounded border px-3 py-1 text-sm">{issue.status === 'OPEN' ? 'Mark resolved' : 'Reopen'}</button></div><p className="mt-2 text-sm leading-6">{issue.details}</p><p className="mt-2 text-xs text-[#806b5b]">{issue.orderReference ? `Order ${issue.orderReference} · ` : ''}{issue.status} · opened by {issue.createdBy} · {new Date(issue.createdAt).toLocaleString()}{issue.resolvedBy ? ` · resolved by ${issue.resolvedBy}` : ''}</p></article>)}{issues.length === 0 && <p className="rounded border bg-white p-6 text-sm text-[#806b5b]">No follow-ups recorded.</p>}</div>}
  </PageContainer></section>
}
