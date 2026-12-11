// @vitest-environment nuxt
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  mockNuxtImport,
  mountSuspended,
  registerEndpoint,
} from '@nuxt/test-utils/runtime'
import { createError, readBody } from 'h3'
import { defineComponent, h, type PropType } from 'vue'
import AdminDashboard from '../../../app/pages/adminDashboard.vue'

const mocks = vi.hoisted(() => ({ toastAdd: vi.fn() }))
mockNuxtImport('useToast', () => () => ({ add: mocks.toastAdd }))

const sampleUser = {
  id: 'user-1',
  name: 'Taylor Reed',
  email: 'taylor@example.com',
  phoneNumber: null,
  emailVerified: true,
  admin: false,
  blocked: false,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
  hasPrayerRequest: false,
  prayerRequestCount: 0,
}

interface MenuItem {
  label?: string
  onSelect?: (event: Event) => void
  children?: MenuItem[]
}

const DropdownStub = defineComponent({
  props: {
    items: {
      type: Array as PropType<MenuItem[][]>,
      required: true,
    },
  },
  setup(props) {
    return () => h('div', props.items.flat().flatMap(item =>
      (item.children ?? []).map(action =>
        h('button', { type: 'button', onClick: action.onSelect }, action.label),
      ),
    ))
  },
})

describe('Admin dashboard user statuses', () => {
  let user = { ...sampleUser }
  let rejectUpdate = false
  const patchBody = vi.fn()

  beforeAll(() => {
    registerEndpoint('/api/users', () => [user])
    registerEndpoint('/api/users/allProgress', () => [])
    registerEndpoint('/api/users/currentUser', () => ({
      ...sampleUser,
      id: 'viewer-admin',
      name: 'Test Admin',
      email: 'admin@example.com',
      admin: true,
    }))
    registerEndpoint('/api/users/user-1', {
      method: 'PATCH',
      handler: async event => {
        patchBody(await readBody(event))

        if (rejectUpdate) {
          throw createError({
            statusCode: 409,
            statusMessage: 'Status could not be updated',
          })
        }

        user = { ...user, blocked: true }
        return user
      },
    })
  })

  beforeEach(() => {
    user = { ...sampleUser }
    rejectUpdate = false
    vi.clearAllMocks()
  })

  async function mountDashboard() {
    return await mountSuspended(AdminDashboard, {
      global: { stubs: { UDropdownMenu: DropdownStub } },
    })
  }

  function findRow(root: Element) {
    const row = Array.from(root.querySelectorAll<HTMLTableRowElement>('tbody tr'))
      .find(row => row.cells[0]?.textContent?.trim() === sampleUser.name)

    if (!row) throw new Error('Could not find Taylor’s row')
    return row
  }

  function statusText(root: Element) {
    return findRow(root).cells[3]?.textContent?.trim().toLowerCase()
  }

  function selectBlocked(root: Element) {
    const button = Array.from(findRow(root).querySelectorAll('button'))
      .find(button => button.textContent?.trim() === 'Blocked')

    if (!button) throw new Error('Could not find the Blocked status action')
    button.click()
  }

  // Test Case 1: Change Verified to Blocked and verify the request and new badge.
  it('saves and displays Blocked status', async () => {
    const wrapper = await mountDashboard()

    try {
      expect(statusText(wrapper.element)).toBe('verified')
      selectBlocked(wrapper.element)

      await vi.waitFor(() => {
        expect(patchBody).toHaveBeenCalledWith(
          expect.objectContaining({ status: 'blocked' }),
        )
        expect(statusText(wrapper.element)).toBe('blocked')
      })
    } finally {
      wrapper.unmount()
    }
  })

  // Test Case 2: Reject the update and verify the error toast appears
  // while the original Verified status stays visible.
  it('keeps the original status when the update fails', async () => {
    rejectUpdate = true
    const wrapper = await mountDashboard()

    try {
      expect(statusText(wrapper.element)).toBe('verified')
      selectBlocked(wrapper.element)

      await vi.waitFor(() => {
        expect(mocks.toastAdd).toHaveBeenCalledWith(
          expect.objectContaining({ title: 'Update failed', color: 'error' }),
        )
        expect(statusText(wrapper.element)).toBe('verified')
      })
    } finally {
      wrapper.unmount()
    }
  })
})