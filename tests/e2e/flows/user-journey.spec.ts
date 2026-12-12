import { test, expect } from '@playwright/test'
import {
 newContext, uniqueEmail, signup, login, logout, goTo,
 stubYouTube, completeChapter, uniquePhone,
} from '../helpers/flows'


test('learner: sign up, explore, finish a chapter, log out and back in', async ({ browser }) => {
 test.setTimeout(240_000)
 const ctx = await newContext(browser)
 const page = await ctx.newPage()
 await stubYouTube(page)
 const email = uniqueEmail('learner')
 const toc = page.getByRole('navigation', { name: 'Table of Contents' })


 await test.step('sign up with name, email and phone, then enter the emailed code', () =>
   signup(page, { name: 'E2E Learner', email, phone: uniquePhone() }))


const lockedBadges = page.getByRole('link', { name: /badge, locked/ })
let totalBadges = 0

await test.step('homepage shows only locked badges and the table of contents', async () => {
  await expect(page.getByRole('heading', { name: 'Course Dashboard' })).toBeVisible()
  await expect(lockedBadges.first()).toBeVisible()
  totalBadges = await lockedBadges.count()
  expect(totalBadges).toBeGreaterThan(0)
  await expect(page.getByRole('link', { name: /badge, earned/ })).toHaveCount(0)
  await expect(toc).toBeVisible()
})


 await test.step('table of contents sections collapse and expand', async () => {
   const header = toc.locator('h2 button').first()
   await expect(header).toHaveAttribute('aria-expanded', 'true')
   await header.click()
   await expect(header).toHaveAttribute('aria-expanded', 'false')
   await header.click()
   await expect(header).toHaveAttribute('aria-expanded', 'true')
 })


 await test.step('contact page and resources page', async () => {
   await goTo(page, 'Contact')
   await expect(page.getByRole('heading', { name: 'Contact Us' })).toBeVisible()
   await expect(page.getByRole('link', { name: /help@strongerwomen.com/ }))
     .toHaveAttribute('href', 'mailto:help@strongerwomen.com')
   await goTo(page, 'Resources')
   await expect(page.getByRole('heading', { name: 'Emergency Resources' })).toBeVisible()
   await goTo(page, 'Dashboard')
   await expect(page.getByRole('heading', { name: 'Course Dashboard' })).toBeVisible()
 })


 await test.step('open Chapter 1 from the table of contents and finish every step', async () => {
   await toc.locator('a[href="/chapters/chapter-1"]').click()
   await expect(page).toHaveURL(/\/chapters\/chapter-1/)
   await completeChapter(page)
 })


 await test.step('move to the next chapter, then back to the previous one', async () => {
   await page.getByRole('button', { name: 'Next chapter' }).click()
   await expect(page).toHaveURL(/\/chapters\/(?!chapter-1(\?|$))/)
   await page.getByRole('button', { name: 'Previous chapter' }).click()
   await expect(page).toHaveURL(/\/chapters\/chapter-1/)
 })


 await test.step('the finished chapter earns its badge on the homepage', async () => {
   await goTo(page, 'Dashboard')
   await expect(page.getByRole('link', { name: /Chapter 1 coffee mug badge, earned/ })).toBeVisible()
 })


 await test.step('jump to any other chapter from the table of contents', async () => {
   await toc.locator('a[href^="/chapters/"]:not([href="/chapters/chapter-1"])').first().click()
   await expect(page).toHaveURL(/\/chapters\/(?!chapter-1(\?|$))/)
   await goTo(page, 'Dashboard')
 })


 await test.step('log out, log back in with the existing account, progress is kept', async () => {
   await logout(page)
   await login(page, email)
   await expect(page.getByRole('link', { name: /Chapter 1 coffee mug badge, earned/ })).toBeVisible()
 })


 await ctx.close()
})
