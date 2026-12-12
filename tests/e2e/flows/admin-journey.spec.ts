//Admin-journey.spec.ts

import { test, expect } from '@playwright/test'
import {
 newContext, uniqueEmail, signup, login, goTo, gotoReady, openUser, setUser, ADMIN_STATE, uniquePhone,
} from '../helpers/flows'


test('admin verifies, un-verifies, promotes, demotes and blocks a user', async ({ browser }) => {
 const email = uniqueEmail('managed')


 const userCtx = await newContext(browser)
 const user = await userCtx.newPage()
 await signup(user, { name: 'E2E Managed', email, phone: uniquePhone() })


 const adminCtx = await newContext(browser, ADMIN_STATE)
 const admin = await adminCtx.newPage()
 await openUser(admin, email)


 await test.step('mark non-verified, then verified', async () => {
   await setUser(admin, 'Status', 'Non-verified')
   await expect(admin.getByText('non-verified', { exact: true }).filter({ visible: true })).toBeVisible()
   await setUser(admin, 'Status', 'Verified')
   await expect(admin.getByText('verified', { exact: true }).filter({ visible: true })).toBeVisible()
 })


 await test.step('promote to admin: the user now reaches the admin dashboard', async () => {
   await setUser(admin, 'Role', 'Admin')
   await gotoReady(user, '/')
   await goTo(user, 'Admin')
   await expect(user).toHaveURL(/\/adminDashboard/)
   await expect(user.getByRole('heading', { name: 'Admin Dashboard' })).toBeVisible()
 })


 await test.step('demote back to user', async () => {
   await setUser(admin, 'Role', 'User')
 })


 await test.step('block, then unblock: the user can log in again', async () => {
   await setUser(admin, 'Status', 'Blocked')
   await expect(admin.getByText('blocked', { exact: true }).filter({ visible: true })).toBeVisible()


   await setUser(admin, 'Status', 'Verified')
   const again = await (await newContext(browser)).newPage()
   await login(again, email)
   await expect(again.getByRole('heading', { name: 'Course Dashboard' })).toBeVisible()
 })


 await userCtx.close()
 await adminCtx.close()
})


test('admin adds a user, who can then log in with the existing account', async ({ browser }) => {
 const email = uniqueEmail('added')
 const adminCtx = await newContext(browser, ADMIN_STATE)
 const admin = await adminCtx.newPage()


 await gotoReady(admin, '/adminDashboard')
 await admin.getByRole('button', { name: 'Add User' }).click()
 const dialog = admin.getByRole('dialog')
 await dialog.getByPlaceholder('Full name').fill('E2E Added User')
 await dialog.getByPlaceholder('name@example.com').fill(email)
 await dialog.getByPlaceholder('(555) 123-4567').fill(uniquePhone())
 await dialog.getByRole('combobox').nth(0).click()
 await admin.getByRole('option', { name: 'User', exact: true }).click()
 await dialog.getByRole('combobox').nth(1).click()
 await admin.getByRole('option', { name: 'Verified', exact: true }).click()
 await dialog.getByRole('button', { name: 'Submit' }).click()
 const created = admin.getByText('User created', { exact: true })
 const failed = admin.getByText('Could not create user', { exact: true })
 await expect(created.or(failed)).toBeVisible()
 if (await failed.isVisible()) {
   const detail = await admin.locator('[data-slot="description"]').first().textContent()
   throw new Error(`Add User was rejected: ${detail}`)
 }


 const userCtx = await newContext(browser)
 const user = await userCtx.newPage()
 await login(user, email)
 await expect(user.getByRole('heading', { name: 'Course Dashboard' })).toBeVisible()


 await adminCtx.close()
 await userCtx.close()
})
