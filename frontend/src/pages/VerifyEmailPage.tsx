import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageContainer } from '../components/common/PageContainer'
import { confirmEmailVerification } from '../services/auth'

export function VerifyEmailPage() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const [state, setState] = useState<'loading'|'success'|'error'>(token ? 'loading' : 'error')
  const [message, setMessage] = useState(token ? 'Verifying your email…' : 'This verification link is missing its token.')
  useEffect(() => {
    if (!token) return
    let active = true
    confirmEmailVerification(token).then(() => { if(active){setState('success');setMessage('Your email is verified. You can now continue shopping.')} }).catch((error:unknown) => { if(active){setState('error');setMessage(error instanceof Error ? error.message : 'This link is invalid or expired.')}})
    return () => { active=false }
  }, [token])
  return <PageContainer className="py-16"><section className="mx-auto max-w-xl rounded-3xl border border-sand/60 bg-white/80 p-8 text-center shadow-soft"><p className="text-xs font-semibold uppercase tracking-[0.2em] text-mocha">Slayed By Sharline</p><h1 className="mt-3 font-display text-4xl text-brown">{state==='success'?'Email verified':state==='loading'?'Verifying email':'Verification needed'}</h1><p role="status" className="mt-4 text-sm leading-6 text-mocha">{message}</p>{state==='error'&&<p className="mt-4 text-sm text-mocha">Sign in to your account and request a fresh verification email.</p>}<Link to="/account" className="mt-6 inline-flex rounded-full bg-brown px-6 py-3 text-sm font-semibold text-cream">Continue to account</Link></section></PageContainer>
}
