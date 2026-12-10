import { useEffect, useState } from 'react'
import { PageContainer } from '../components/common/PageContainer'
import { AdminPageHeader } from '../components/admin/AdminPageHeader'
import { getOperationsIssueHistory, getOperationsOfferHistory, getOperationsOrderHistory, getOperationsPriceHistory, getOperationsStockHistory, type OperationsIssueEvent, type OperationsOfferEvent, type OperationsOrderEvent, type OperationsPriceHistory, type OperationsStockHistory } from '../services/operations'

interface ActivityRow { id:string; type:string; product:string; variant:string; change:string; reason:string; staff:string; at:string }
export function OperationsHistoryPage({ kind }: { kind:'stock'|'activity' }) {
  const [stock,setStock]=useState<OperationsStockHistory[]>([])
  const [prices,setPrices]=useState<OperationsPriceHistory[]>([])
  const [offers,setOffers]=useState<OperationsOfferEvent[]>([])
  const [issues,setIssues]=useState<OperationsIssueEvent[]>([])
  const [orders,setOrders]=useState<OperationsOrderEvent[]>([])
  const [error,setError]=useState('')
  const [loading,setLoading]=useState(true)
  useEffect(()=>{Promise.all([getOperationsStockHistory(),getOperationsPriceHistory(),getOperationsOfferHistory(),getOperationsIssueHistory(),getOperationsOrderHistory()]).then(([s,p,o,i,ord])=>{setStock(s);setPrices(p);setOffers(o);setIssues(i);setOrders(ord)}).catch(e=>setError(e instanceof Error?e.message:'History could not be loaded.')).finally(()=>setLoading(false))},[])
  const stockRows:ActivityRow[]=stock.map(x=>({id:x.id,type:'Stock adjustment',product:x.productName,variant:x.sku,change:`${x.previousStock} → ${x.newStock}`,reason:x.reason,staff:x.staffName,at:x.changedAt}))
  const priceRows:ActivityRow[]=prices.map(x=>({id:x.id,type:'Price change',product:x.productName,variant:x.sku,change:`KES ${x.previousPriceKes} → KES ${x.newPriceKes}`,reason:'Selling price update',staff:x.staffName,at:x.changedAt}))
  const offerRows:ActivityRow[]=offers.map(x=>({id:x.id,type:`Offer ${x.action.toLowerCase()}`,product:x.offerName,variant:[x.productName,x.sku].filter(Boolean).join(' · '),change:'—',reason:'Promotion change',staff:x.staffName,at:x.changedAt}))
  const issueRows:ActivityRow[]=issues.map(x=>({id:x.id,type:`Issue ${x.action.toLowerCase()}`,product:x.title,variant:x.orderReference??'',change:'—',reason:'Follow-up status',staff:x.staffName,at:x.changedAt}))
  const orderRows:ActivityRow[]=orders.map(x=>({id:x.id,type:'Order status',product:x.orderReference,variant:'',change:`${x.fromStatus} → ${x.toStatus}`,reason:'Fulfilment update',staff:x.staffName,at:x.changedAt}))
  const rows=(kind==='stock'?stockRows:[...stockRows,...priceRows,...offerRows,...issueRows,...orderRows]).sort((a,b)=>b.at.localeCompare(a.at))
  return <section className="py-8 sm:px-5"><PageContainer><AdminPageHeader eyebrow="Accountability" title={kind==='stock'?'Stock adjustments':'Activity history'} description="Persisted, staff-attributed inventory, selling-price and promotion changes."/>{error&&<p role="alert" className="mt-4 text-red-800">{error}</p>}{loading?<p role="status" className="py-10">Loading activity…</p>:<div className="mt-6 overflow-x-auto rounded-xl border border-[#e6d9d1] bg-white"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-[#f5efe5] text-xs uppercase text-[#806b5b]"><tr><th className="p-3">Action</th><th>Product / SKU</th><th>Before → after</th><th>Reason</th><th>Staff</th><th>Time</th></tr></thead><tbody>{rows.map(r=><tr key={`${r.id}-${r.type}`} className="border-t border-[#eee5dc]"><td className="p-3">{r.type}</td><td>{r.product}<span className="block text-xs text-[#806b5b]">{r.variant}</span></td><td>{r.change}</td><td>{r.reason}</td><td>{r.staff}</td><td>{new Date(r.at).toLocaleString()}</td></tr>)}</tbody></table>{rows.length===0&&<p className="p-6 text-sm text-[#806b5b]">No changes have been recorded.</p>}</div>}</PageContainer></section>
}
