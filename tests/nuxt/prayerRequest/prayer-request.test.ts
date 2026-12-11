// @vitest-environment nuxt

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mountSuspended, mockNuxtImport, registerEndpoint } from '@nuxt/test-utils/runtime'
import { ref } from 'vue'
import PrayerRequestPage from '../../../app/pages/prayer-request.vue'

registerEndpoint('/api/auth/get-session', () => ({ user: { id: 'user-1' } }))

const mocks = vi.hoisted(() => ({
  currentUser: { admin: false } as { admin: boolean } | null,
  requests: [] as { id: string; request: string; submittedAt: string }[],
  postShouldFail: false,
  fetchRequests: vi.fn(),
  refreshRequests: vi.fn(),
  dollarFetch: vi.fn(),
}))

mockNuxtImport('useNuxtData', () => (key: string) => {
  if (key === 'current-user') {
    return { data: ref(mocks.currentUser) }
  }
  return { data: ref(null) }
})

mockNuxtImport('useFetch', () => (url: string) => {
  if (url === '/api/prayer-requests') {
    mocks.fetchRequests(url)
    const data = ref(mocks.requests)
    mocks.refreshRequests.mockImplementation(async () => {
      data.value = [...mocks.requests]
    })
    return {
      data,
      pending: ref(false),
      error: ref(null),
      refresh: mocks.refreshRequests,
    }
  }
  return { data: ref(null), pending: ref(false), error: ref(null), refresh: vi.fn() }
})

mockNuxtImport('$fetch', () => mocks.dollarFetch)

describe('Prayer Request Page (prayer-request.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.currentUser = { admin: false }
    mocks.requests = [
      {
        id: 'pr-1',
        request: 'Pray for my family this week.',
        submittedAt: '2026-11-20T15:30:00.000Z',
      },
    ]
    mocks.postShouldFail = false
    mocks.dollarFetch.mockImplementation(async (url: string, options?: { method?: string; body?: { request: string } }) => {
      if (url === '/api/auth/get-session') {
        return { user: { id: 'user-1' } }
      }
      if (url === '/api/prayer-requests' && options?.method === 'POST') {
        if (mocks.postShouldFail) {
          throw new Error('Server error')
        }
        const created = {
          id: `pr-${mocks.requests.length + 1}`,
          request: options.body?.request ?? '',
          submittedAt: '2026-12-01T12:00:00.000Z',
        }
        mocks.requests = [created, ...mocks.requests]
        return created
      }
      return null
    })
  })

  it('displays existing prayer requests from the API', async () => {
    const wrapper = await mountSuspended(PrayerRequestPage)

    expect(wrapper.get('h1').text()).toBe('Prayer Request')
    expect(wrapper.get('h2').text()).toBe('Your requests')
    expect(wrapper.text()).toContain('Pray for my family this week.')
    expect(wrapper.text()).toContain('Submitted:')
    expect(mocks.fetchRequests).toHaveBeenCalledWith('/api/prayer-requests')
  })

  it('shows empty state when the user has no prayer requests', async () => {
    mocks.requests = []
    const wrapper = await mountSuspended(PrayerRequestPage)

    expect(wrapper.text()).toContain('No prayer requests yet.')
    expect(wrapper.find('ul > li').exists()).toBe(false)
  })

  it('validates that an empty or whitespace-only prayer request cannot be submitted', async () => {
    const wrapper = await mountSuspended(PrayerRequestPage)
    mocks.dollarFetch.mockClear()

    await wrapper.get('textarea').setValue('   ')
    await wrapper.get('form').trigger('submit')

    expect(wrapper.text()).toContain('Please write your prayer request.')
    expect(mocks.dollarFetch).not.toHaveBeenCalled()
  })

  it('submits a valid prayer request, clears the input, and refreshes the list', async () => {
    const wrapper = await mountSuspended(PrayerRequestPage)

    await wrapper.get('textarea').setValue('  Strength and peace for tomorrow  ')
    await wrapper.get('form').trigger('submit')

    await vi.waitFor(() => {
      expect(mocks.dollarFetch).toHaveBeenCalledWith('/api/prayer-requests', {
        method: 'POST',
        body: { request: 'Strength and peace for tomorrow' },
      })
    })

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Your prayer request was submitted.')
      expect(wrapper.text()).toContain('Strength and peace for tomorrow')
    })

    expect((wrapper.get('textarea').element as HTMLTextAreaElement).value).toBe('')
    expect(mocks.refreshRequests).toHaveBeenCalledOnce()
  })

  it('shows an error message when submitting a prayer request fails', async () => {
    mocks.postShouldFail = true
    const wrapper = await mountSuspended(PrayerRequestPage)

    await wrapper.get('textarea').setValue('Please pray for guidance')
    await wrapper.get('form').trigger('submit')

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Could not submit. Please try again.')
    })
    expect(wrapper.text()).not.toContain('Your prayer request was submitted.')
  })

  it('disables submission and shows notice when current user is an admin', async () => {
    mocks.currentUser = { admin: true }
    const wrapper = await mountSuspended(PrayerRequestPage)
    mocks.dollarFetch.mockClear()

    expect(wrapper.get('[role="status"]').text()).toContain('Prayer requests are for users only')
    expect(wrapper.get('textarea').attributes('disabled')).toBeDefined()
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeDefined()

    await wrapper.get('form').trigger('submit')
    expect(mocks.dollarFetch).not.toHaveBeenCalled()
  })
})
