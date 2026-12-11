import { describe,expect,it } from 'vitest'
import { getCheckoutAccountRequirement } from './checkout-requirements'

describe('checkout account requirement guidance',()=>{
 it('explains email verification and offers resend',()=>expect(getCheckoutAccountRequirement('EMAIL_UNVERIFIED')).toEqual({title:'Verify your email to place your order',action:'Resend verification email'}))
 it('directs missing or invalid phone numbers to profile completion',()=>{expect(getCheckoutAccountRequirement('PHONE_MISSING')?.action).toBe('Complete phone number');expect(getCheckoutAccountRequirement('PHONE_INVALID')?.title).toBe('Update your phone number')})
 it('does not misclassify unrelated checkout failures',()=>expect(getCheckoutAccountRequirement('STOCK_CONFLICT')).toBeNull())
})
