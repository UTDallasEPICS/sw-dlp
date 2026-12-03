// @vitest-environment nuxt
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import type { DOMWrapper } from '@vue/test-utils'
import AdminDashboard from '../../../app/pages/adminDashboard.vue'

const baseUser = {
  phoneNumber: null,
  emailVerified: true,
  admin: false,
  blocked: false,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
  hasPrayerRequest: false,
  prayerRequestCount: 0,
}

const sampleUsers = [
  {
    ...baseUser,
    id: 'user-1',
    name: 'Taylor Reed',
    email: 'taylor@example.com',
    hasPrayerRequest: true,
    prayerRequestCount: 1,
  },
  {
    ...baseUser,
    id: 'user-2',
    name: 'Jordan Lee',
    email: 'jordan@example.com',
  },
  {
    ...baseUser,
    id: 'admin-1',
    name: 'Casey Chen',
    email: 'casey@example.com',
    admin: true,
  },
]

const sampleRequest = {
  id: 'request-1',
  request: 'Please pray for my family.',
  submittedAt: '2026-01-02T10:00:00.000Z',
}

function findDetailsButton(
  wrapper: Awaited<ReturnType<typeof mountSuspended>>,
  userName: string,
) {
  const row = wrapper.findAll('tbody tr')
    .find((row: DOMWrapper<HTMLTableRowElement>) =>
      row.text().includes(userName),
    )

  if (!row) throw new Error(`Could not find the row for ${userName}`)

  const button = row.findAll('button')
    .find((button: DOMWrapper<HTMLButtonElement>) =>
      button.text().includes('Details')
      || button.attributes('aria-label') === 'Details',
    )

  if (!button) throw new Error(`Could not find the Details button for ${userName}`)

  return button
}

describe('Admin dashboard prayer requests', () => {
  beforeAll(() => {
    registerEndpoint('/api/users', () => sampleUsers)
    registerEndpoint('/api/users/allProgress', () => [])
    registerEndpoint('/api/users/currentUser', () => ({
      id: 'viewer-admin',
      name: 'Test Admin',
      email: 'admin@example.com',
      admin: true,
      blocked: false,
    }))

    registerEndpoint('/api/prayer-requests/user-1', () => [sampleRequest])
    registerEndpoint('/api/prayer-requests/user-2', () => [])
  })

  // Test Case 1: Expand Taylor's row and verify that her prayer request appears.
  it('loads and displays a prayer request when a user row expands', async () => {
    const wrapper = await mountSuspended(AdminDashboard)

    try {
      await findDetailsButton(wrapper, 'Taylor Reed').trigger('click')

      await vi.waitFor(() => {
        expect(wrapper.text()).toContain(sampleRequest.request)
      })
    } finally {
      wrapper.unmount()
    }
  })

  // Test Case 2: Expand Jordan's row and verify that "No prayer requests."
  // appears when the API returns an empty list.
  it('shows an empty message for a user with no prayer requests', async () => {
    const wrapper = await mountSuspended(AdminDashboard)

    try {
      await findDetailsButton(wrapper, 'Jordan Lee').trigger('click')

      await vi.waitFor(() => {
        expect(wrapper.text()).toContain('No prayer requests.')
      })
    } finally {
      wrapper.unmount()
    }
  })

  // Test Case 3: Expand Casey's admin row and verify the row opens
  // while the Prayer Requests panel stays hidden.
  it('hides the Prayer Requests panel for an admin account', async () => {
    const wrapper = await mountSuspended(AdminDashboard)

    try {
      await findDetailsButton(wrapper, 'Casey Chen').trigger('click')

      // Confirm the row expanded before checking that the panel is hidden.
      await vi.waitFor(() => {
        expect(wrapper.text()).toContain('Completed Chapters')
      })

      const headings = wrapper.findAll('h3').map(heading => heading.text())
      expect(headings).not.toContain('Prayer Requests')
    } finally {
      wrapper.unmount()
    }
  })
})