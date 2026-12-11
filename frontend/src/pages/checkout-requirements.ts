export type CheckoutAccountRequirementCode = 'EMAIL_UNVERIFIED'|'PHONE_MISSING'|'PHONE_INVALID'
export function getCheckoutAccountRequirement(code:string|undefined):{title:string;action:string}|null{
 switch(code){
  case 'EMAIL_UNVERIFIED':return{title:'Verify your email to place your order',action:'Resend verification email'}
  case 'PHONE_MISSING':return{title:'Add a phone number to your account',action:'Complete phone number'}
  case 'PHONE_INVALID':return{title:'Update your phone number',action:'Update phone number'}
  default:return null
 }
}
