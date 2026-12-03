import { expect, test, type Browser, type Page } from '@playwright/test'
import { getLatestOtp } from './otp'


export const ADMIN_STATE = 'tmp/.auth/admin.json'
export const BLOCKED = /blocked/i
export const PHONE = '555-123-4567'
const EMPTY = { cookies: [], origins: [] }


export const uniqueEmail = (tag: string) =>
 `e2e+${tag}${Date.now()}${Math.floor(Math.random() * 1000)}@example.com`

export const uniquePhone = () => `555${String(Date.now()).slice(-7)}`

/** New browser context that keeps the current project's viewport (desktop or mobile). */
export function newContext(browser: Browser, storageState: string | typeof EMPTY = EMPTY) {
 const u = test.info().project.use
 return browser.newContext({
   baseURL: u.baseURL, viewport: u.viewport, userAgent: u.userAgent,
   isMobile: u.isMobile, hasTouch: u.hasTouch, deviceScaleFactor: u.deviceScaleFactor,
   storageState,
 })
}


/* ---------- auth ---------- */
export async function typeOtp(page: Page, email: string) {
 await page.locator('.otp-input input').first().click()
 await page.keyboard.type(await getLatestOtp(email))
}


export async function gotoReady(page: Page, path: string) {
 await page.goto(path)
 await page.waitForFunction(
   () =>
     (window as unknown as { useNuxtApp?: () => { isHydrating: boolean } })
       .useNuxtApp?.().isHydrating === false,
   undefined,
   { timeout: 30_000 },
 )
}


export async function requestLoginCode(page: Page, email: string) {
 await gotoReady(page, '/auth')
 const input = page.getByPlaceholder('Enter email')
 await input.fill(email)
 await expect(input).toHaveValue(email) // confirms the text stayed in the box
 await page.getByRole('button', { name: 'Login' }).click()
 await page.waitForURL(/\/login\?email=/, { timeout: 30_000 })
}


export async function login(page: Page, email: string) {
 await requestLoginCode(page, email)
 await typeOtp(page, email)
 await page.getByRole('button', { name: 'Login' }).click()
 await expect(page).toHaveURL('/')
}


export async function signup(page: Page, u: { name: string; email: string; phone: string }) {
  await gotoReady(page, '/signup')

  const name = page.getByPlaceholder('Enter name')
  const email = page.getByPlaceholder('Enter email')
  const phone = page.getByPlaceholder('Enter phone number')
  await name.fill(u.name)
  await email.fill(u.email)
  await phone.fill(u.phone)
  await expect(name).toHaveValue(u.name)
  await expect(email).toHaveValue(u.email)
  await expect(phone).not.toHaveValue('')

  await page.getByRole('button', { name: 'Create Account' }).click()
  await page.waitForURL(/\/signup\/verify/, { timeout: 30_000 })

  await typeOtp(page, u.email)
  await page.getByRole('button', { name: /Verify/ }).click()

  try {
    await expect(page).toHaveURL('/', { timeout: 15_000 })
  } catch {
    const alerts = await page.locator('[role="alert"], [data-slot="description"]').allTextContents()
    const body = (await page.locator('main').innerText()).replace(/\s+/g, ' ').trim()
    throw new Error(`Verify did not finish. URL: ${page.url()} | Toasts: ${alerts.join(' / ')} | Page: ${body}`)
  }
}


/** Blocked users may be told at the email step or only after the code is submitted. */
export async function attemptLogin(page: Page, email: string) {
 await page.goto('/auth')
 await page.getByPlaceholder('Enter email').fill(email)
 await page.getByRole('button', { name: 'Login' }).click()
 await expect(
   page.getByText(BLOCKED).first().or(page.getByText('Enter verification code')),
 ).toBeVisible()
 if (page.url().includes('/login')) {
   await typeOtp(page, email)
   await page.getByRole('button', { name: 'Login' }).click()
 }
 await expect(page.getByText(BLOCKED).first()).toBeVisible()
}


/* ---------- navigation (desktop header or mobile hamburger) ---------- */
export async function goTo(page: Page, name: 'Dashboard' | 'Contact' | 'Resources' | 'Admin') {
 const burger = page.getByRole('button', { name: 'Open menu' })
 if (await burger.isVisible()) {
   await burger.click()
   await page.locator('#mobile-menu').getByRole('link', { name, exact: true }).click()
 } else {
   await page.locator('header').getByRole('link', { name, exact: true }).click()
 }
}


export async function logout(page: Page) {
 const burger = page.getByRole('button', { name: 'Open menu' })
 if (await burger.isVisible()) {
   await burger.click()
   await page.locator('#mobile-menu').getByRole('button', { name: 'Logout' }).click()
 } else {
   await page.locator('header').getByRole('button', { name: 'Logout' }).click()
 }
 await expect(page).toHaveURL(/\/auth/)
}


/* ---------- course ---------- */
/** YouTube is replaced with a fake player so "video watched" is deterministic and offline. */
export async function stubYouTube(page: Page) {
 await page.context().route('**/iframe_api', route =>
   route.fulfill({
     contentType: 'application/javascript',
     body: `
       window.YT = { Player: function (host, opts) {
         const b = document.createElement('button')
         b.textContent = 'Play video'
         b.setAttribute('data-testid', 'fake-yt-play')
         b.onclick = () => opts.events.onStateChange({ data: 1 })
         host.appendChild(b)
         this.destroy = () => b.remove()
       } }
       if (window.onYouTubeIframeAPIReady) window.onYouTubeIframeAPIReady()
     `,
   }),
 )
}


async function answerActivity(page: Page) {
 const cards = page.locator('div.rounded-2xl.border-pink-100')
 await expect(cards.first()).toBeVisible()
 for (let i = 0; i < (await cards.count()); i++) {
   const card = cards.nth(i)
   const box = card.locator('textarea').first()
   if (await box.count()) await box.fill('E2E answer')
   else await card.getByRole('button').first().click() // first multiple-choice option
 }
}


/** Walks every step of the open chapter (video, readings, activity) until the last step. */
export async function completeChapter(page: Page) {
 for (let i = 0; i < 40; i++) {
   const label = await page.locator('button[aria-current="step"]').getAttribute('aria-label')


   if (label === 'Video') {
     for (const b of await page.getByTestId('fake-yt-play').all()) await b.click()
     await expect(page.locator('button[aria-label="Video"]')).toHaveClass(/bg-brand-100/)
   } else if (label?.startsWith('Reading')) {
     await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
     await expect(page.getByRole('button', { name: 'Reading completed' })).toBeVisible()
   } else if (label === 'Activity') {
     await answerActivity(page)
     const submit = page.getByRole('button', { name: 'Submit Activity' })
     await expect(submit).toBeEnabled()
     await submit.click()
     await expect(submit).toBeHidden() // results are now shown
   }


   const next = page.getByRole('button', { name: 'Next step' })
   if (!(await next.isVisible())) return // last step shows "Next chapter" instead
   await next.click()
 }
}


/* ---------- admin dashboard ---------- */
export async function openUser(admin: Page, email: string) {
 await gotoReady(admin, '/adminDashboard')
 await admin.getByPlaceholder('Search by name, email, or phone number').fill(email)
 await expect(admin.getByText(email).filter({ visible: true })).toBeVisible()
}


export async function setUser(
 admin: Page,
 group: 'Role' | 'Status',
 choice: 'Admin' | 'User' | 'Verified' | 'Non-verified' | 'Blocked',
) {
 await admin.getByRole('button', { name: 'Edit user' }).click()
 await admin.getByRole('menuitem', { name: group, exact: true }).click()
 const patched = admin.waitForResponse(
   r => r.request().method() === 'PATCH' && /\/api\/users\//.test(r.url()) && r.ok(),
 )
 await admin.getByRole('menuitemcheckbox', { name: choice, exact: true }).click()
 await patched
}
