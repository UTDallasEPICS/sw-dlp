import { expect, it, vi } from 'vitest'
import { mockNuxtImport, mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { ref } from 'vue'
import App from '../../../app/app.vue'

const { signOut, navigateTo, addToast } = vi.hoisted(() => ({
  signOut: vi.fn(),
  navigateTo: vi.fn(),
  addToast: vi.fn(),
}))

vi.mock('../../../app/utils/auth-client', () => ({
  authClient: {
    signOut,
    useSession: () => ({ data: ref({ user: { id: 'test-user' } }) }),
  },
}))
mockNuxtImport('navigateTo', () => navigateTo)
mockNuxtImport('useToast', () => () => ({ add: addToast }))
registerEndpoint('/api/users/currentUser', () => ({ admin: false, blocked: false }))

it('keeps the user on the page after logout fails and allows a retry', async () => {
  signOut.mockRejectedValueOnce(new Error('Sign-out failed')).mockResolvedValueOnce(undefined)
  const wrapper = await mountSuspended(App, { global: { stubs: { NuxtPage: true } } })
  const logout = wrapper.get('nav[aria-label="Account navigation"] button')

  await logout.trigger('click')
  await flushPromises()

  expect(addToast).toHaveBeenCalledWith(expect.objectContaining({ title: 'Could not log out' }))
  expect(navigateTo).not.toHaveBeenCalled()

  await logout.trigger('click')
  await flushPromises()

  expect(signOut).toHaveBeenCalledTimes(2)
  expect(navigateTo).toHaveBeenCalledWith('/auth', { external: true, replace: true })
})
