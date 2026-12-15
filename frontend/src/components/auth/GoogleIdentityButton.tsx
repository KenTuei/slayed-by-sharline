import { useEffect, useRef } from 'react'

declare global {
  interface Window { google?: { accounts: { id: { initialize(options:{client_id:string,callback:(response:{credential:string})=>void}):void; renderButton(element:HTMLElement,options:Record<string,string|number>):void } } } }
}
let scriptPromise:Promise<void>|null=null
function loadIdentityScript(){if(window.google)return Promise.resolve();if(!scriptPromise)scriptPromise=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.async=true;script.defer=true;script.onload=()=>resolve();script.onerror=()=>reject(new Error('Google Sign-In could not load.'));document.head.appendChild(script)});return scriptPromise}

export function GoogleIdentityButton({onCredential,onError,disabled=false}:{onCredential:(credential:string)=>void,onError:(message:string)=>void,disabled?:boolean}){
 const container=useRef<HTMLDivElement>(null)
 const credentialHandler=useRef(onCredential);const errorHandler=useRef(onError)
 useEffect(()=>{credentialHandler.current=onCredential;errorHandler.current=onError},[onCredential,onError])
 useEffect(()=>{let active=true;const clientId=import.meta.env.VITE_GOOGLE_OAUTH_CLIENT_ID as string|undefined;if(!clientId)return;loadIdentityScript().then(()=>{if(!active||!container.current||!window.google)return;window.google.accounts.id.initialize({client_id:clientId,callback:(response)=>{if(response.credential)credentialHandler.current(response.credential);else errorHandler.current('Google did not return an identity credential.')}});window.google.accounts.id.renderButton(container.current,{type:'standard',theme:'outline',size:'large',shape:'pill',text:'continue_with',width:360})}).catch((error:unknown)=>{if(active)errorHandler.current(error instanceof Error?error.message:'Google Sign-In could not load.')});return()=>{active=false}},[])
 const configured=Boolean(import.meta.env.VITE_GOOGLE_OAUTH_CLIENT_ID)
 return <div aria-label="Continue with Google" aria-disabled={disabled||!configured} className={disabled||!configured?'pointer-events-none opacity-60':''}>{configured?<div ref={container} className="flex min-h-11 justify-center"/>:<><button type="button" disabled className="min-h-11 w-full rounded-full border border-sand bg-white px-5 text-sm font-semibold text-brown">Continue with Google</button><p role="status" className="mt-1 text-center text-xs text-mocha">Google sign-in is not configured yet.</p></>}</div>
}
