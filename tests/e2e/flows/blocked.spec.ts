//blocked.spec.ts


import { test, expect, type Browser } from '@playwright/test'
import {
 newContext, uniqueEmail, signup, goTo, requestLoginCode, typeOtp, attemptLogin,
 openUser, setUser, ADMIN_STATE, BLOCKED, uniquePhone,
} from '../helpers/flows'


async function arrange(browser: Browser, role: 'user' | 'admin') {
 const email = uniqueEmail(role)
 const userCtx = await newContext(browser)
 const user = await userCtx.newPage()
 await signup(user, { name: `E2E Blocked ${role}`, email, phone: uniquePhone() })


 const adminCtx = await newContext(browser, ADMIN_STATE)
 const admin = await adminCtx.newPage()
 await openUser(admin, email)
 if (role === 'admin') await setUser(admin, 'Role', 'Admin')
 return { email, user, admin }
}


for (const role of ['user', 'admin'] as const) {
 test.describe(`blocked ${role}`, () => {
   test(`a blocked ${role} is told they are blocked when logging in`, async ({ browser }) => {
     const { email, admin } = await arrange(browser, role)
     await setUser(admin, 'Status', 'Blocked')


     const fresh = await (await newContext(browser)).newPage()
     await attemptLogin(fresh, email)
   })


   test(`a ${role} blocked mid-session is sent back to login with a message`, async ({ browser }) => {
     const { user, admin } = await arrange(browser, role)
     await goTo(user, 'Contact')
     await expect(user.getByRole('heading', { name: 'Contact Us' })).toBeVisible()


     await setUser(admin, 'Status', 'Blocked')


     await goTo(user, 'Dashboard')
     await expect(user).toHaveURL(/\/(auth|login)/)
     await expect(user.getByText(BLOCKED).first()).toBeVisible()
   })


   test(`a ${role} blocked while typing the OTP gets a blocked error on submit`, async ({ browser }) => {
     const { email, admin } = await arrange(browser, role)


     const fresh = await (await newContext(browser)).newPage()
     await requestLoginCode(fresh, email)
     await typeOtp(fresh, email) // code entered, not submitted yet


     await setUser(admin, 'Status', 'Blocked')


     await fresh.getByRole('button', { name: 'Login' }).click()
     await expect(fresh.getByText(BLOCKED).first()).toBeVisible()
     await expect(fresh).toHaveURL(/\/login/)
   })
 })
}
