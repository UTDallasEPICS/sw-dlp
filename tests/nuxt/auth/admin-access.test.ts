import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { createMemoryHistory, createRouter } from 'vue-router'
import { ref } from 'vue'
import adminMiddleware from '../../../app/middleware/admin'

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
  routes: [{ path: '/adminDashboard', component: { template: '<div />' } }],
})
function checkAdminAccess() {
  const route = router.currentRoute.value
  return adminMiddleware(route, route)
}

describe('admin route access', () => {
  beforeEach(async () => {
    vi.resetAllMocks()
    await router.push('/adminDashboard')
  })

  it('allows an unblocked administrator', async () => {
    requestFetch.mockResolvedValue({ admin: true, blocked: false })

    await checkAdminAccess()

    expect(requestFetch).toHaveBeenCalledWith('/api/users/currentUser')
    expect(navigateTo).not.toHaveBeenCalled()
  })

  it.each([
    { admin: false, blocked: false },
    { admin: true, blocked: true },
  ])('redirects an ineligible account with flags %j', async (user) => {
    requestFetch.mockResolvedValue(user)

    await checkAdminAccess()

    expect(navigateTo).toHaveBeenCalledWith('/')
  })

  it('redirects to login when there is no session', async () => {
    requestFetch.mockRejectedValue({ statusCode: 401 })

    await checkAdminAccess()

    expect(navigateTo).toHaveBeenCalledWith('/auth')
  })
})
