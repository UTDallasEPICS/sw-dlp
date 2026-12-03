// @vitest-environment nuxt
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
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
  { ...baseUser, id: 'user-1', name: 'Taylor Reed', email: 'taylor@example.com' },
  { ...baseUser, id: 'user-2', name: 'Jordan Lee', email: 'jordan@example.com' },
  { ...baseUser, id: 'user-3', name: 'Casey Chen', email: 'casey@example.com' },
]

// Return progress in a different order to check that the dashboard matches by user ID.
const sampleProgress = [
  {
    userId: 'user-2',
    completedChapters: 3,
    totalChapters: 4,
    progress: 75,
    completedChapterNames: ['Chapter 1', 'Chapter 2', 'Chapter 3'],
  },
  {
    userId: 'user-1',
    completedChapters: 1,
    totalChapters: 4,
    progress: 25,
    completedChapterNames: ['Welcome'],
  },
]

function findUserRow(root: ParentNode, userName: string) {
  const row = Array.from(root.querySelectorAll<HTMLTableRowElement>('tbody tr'))
    .find(row => row.cells[0]?.textContent?.trim() === userName)

  if (!row) throw new Error(`Could not find the row for ${userName}`)

  return row
}

describe('Admin dashboard chapter progress', () => {
  beforeAll(() => {
    registerEndpoint('/api/users', () => sampleUsers)
    registerEndpoint('/api/users/allProgress', () => sampleProgress)
    registerEndpoint('/api/users/currentUser', () => ({
      ...baseUser,
      id: 'viewer-admin',
      name: 'Test Admin',
      email: 'admin@example.com',
      admin: true,
    }))
    registerEndpoint('/api/prayer-requests/user-1', () => [])
  })

  // Test Case 1: Verify that each user gets the correct progress percentage
  // even when the progress API returns records in a different order.
  it('matches progress percentages to users by ID', async () => {
    const wrapper = await mountSuspended(AdminDashboard)

    try {
      expect(findUserRow(wrapper.element, 'Taylor Reed').textContent)
        .toContain('25%')
      expect(findUserRow(wrapper.element, 'Jordan Lee').textContent)
        .toContain('75%')
    } finally {
      wrapper.unmount()
    }
  })

  // Test Case 2: Verify that a user missing from the progress response shows 0%.
  it('shows 0% when the user has no progress record', async () => {
    const wrapper = await mountSuspended(AdminDashboard)

    try {
      expect(findUserRow(wrapper.element, 'Casey Chen').textContent)
        .toContain('0%')
    } finally {
      wrapper.unmount()
    }
  })

  // Test Case 3: Expand Taylor's row and verify that her completed chapter appears.
  it('shows the completed chapter name when a user row expands', async () => {
    const wrapper = await mountSuspended(AdminDashboard)

    try {
      const row = findUserRow(wrapper.element, 'Taylor Reed')
      const detailsButton = Array.from(row.querySelectorAll('button'))
        .find(button =>
          button.textContent?.includes('Details')
          || button.getAttribute('aria-label') === 'Details',
        )

      if (!detailsButton) throw new Error('Could not find the Details button')

      detailsButton.click()

      await vi.waitFor(() => {
        expect(wrapper.text()).toContain('Completed Chapters')
        expect(wrapper.text()).toContain('Welcome')
      })
    } finally {
      wrapper.unmount()
    }
  })
})