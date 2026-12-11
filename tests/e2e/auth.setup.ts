

import { test as setup } from '@playwright/test'
import { login } from './helpers/flows'


setup('log in as admin', async ({ page }) => {
 await login(page, process.env.E2E_ADMIN_EMAIL!)
 await page.context().storageState({ path: 'tmp/.auth/admin.json' })
})
