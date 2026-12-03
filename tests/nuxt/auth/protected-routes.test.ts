import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { createMemoryHistory, createRouter } from 'vue-router'
import { ref } from 'vue'
import authMiddleware from '../../../app/middleware/auth.global'

const { requestFetch, navigateTo } = vi.hoisted(() => ({
  requestFetch: vi.fn(),
  navigateTo: vi.fn(),
}))

mockNuxtImport('useRequestFetch', () => () => requestFetch)
mockNuxtImport('navigateTo', () => navigateTo)
vi.mock('../../../app/utils/auth-client', () => ({
  authClient: { useSession: () => ({ data: ref(null) }) },
}))

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/:pathMatch(.*)*', component: { template: '<div />' } }],
})

async function visit(path: string) {
  const from = router.currentRoute.value
  await router.push(path)
  await authMiddleware(router.currentRoute.value, from)
}

describe('protected page navigation', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    requestFetch.mockResolvedValue(null)
  })

  it.each(['/dashboard', '/profile', '/adminDashboard'])(
    'redirects a guest from %s',
    async (path) => {
      await visit(path)

      expect(requestFetch).toHaveBeenCalledWith('/api/auth/get-session')
      expect(navigateTo).toHaveBeenCalledWith('/auth')
    }
  )

  it('allows a guest to reach all authentication pages', async () => {
    for (const path of ['/auth', '/login', '/signup', '/signup/verify']) await visit(path)

    expect(navigateTo).not.toHaveBeenCalled()
  })

  it('allows a signed-in user to reach a protected page', async () => {
    requestFetch.mockResolvedValue({ user: { id: 'test-user' } })

    await visit('/profile')

    expect(navigateTo).not.toHaveBeenCalled()
  })
})
