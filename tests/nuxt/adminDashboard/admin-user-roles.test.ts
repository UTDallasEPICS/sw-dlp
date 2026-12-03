// @vitest-environment nuxt
import { describe, expect, it, vi } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { readBody } from 'h3'
import { defineComponent, h, type PropType } from 'vue'
import AdminDashboard from '../../../app/pages/adminDashboard.vue'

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

describe('Admin dashboard user roles', () => {
  // Test Case 1: Change Taylor from User to Admin and verify the saved role
  // appears in the Role cell after the API succeeds.
  it('saves and displays the updated role', async () => {
    let user = { ...sampleUser }
    const patchBody = vi.fn()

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
        user = { ...user, admin: true }
        return user
      },
    })

    const wrapper = await mountSuspended(AdminDashboard, {
      global: { stubs: { UDropdownMenu: DropdownStub } },
    })

    try {
      const root: Element = wrapper.element
      const findRow = () => Array.from(
        root.querySelectorAll<HTMLTableRowElement>('tbody tr'),
      ).find(row => row.cells[0]?.textContent?.trim() === sampleUser.name)

      expect(findRow()?.cells[2]?.textContent?.trim()).toBe('User')

      const adminButton = Array.from(findRow()?.querySelectorAll('button') ?? [])
        .find(button => button.textContent?.trim() === 'Admin')

      if (!adminButton) throw new Error('Could not find the Admin role action')
      adminButton.click()

      await vi.waitFor(() => {
        expect(patchBody).toHaveBeenCalledWith(
          expect.objectContaining({ role: 'admin' }),
        )
        expect(findRow()?.cells[2]?.textContent?.trim()).toBe('Admin')
      })
    } finally {
      wrapper.unmount()
    }
  })
})