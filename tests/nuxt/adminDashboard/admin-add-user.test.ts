// @vitest-environment nuxt
import { describe, expect, it, vi } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { readBody } from 'h3'
import { defineComponent, h, nextTick, type PropType } from 'vue'
import AdminDashboard from '../../../app/pages/adminDashboard.vue'

const existingUser = {
  id: 'user-1',
  name: 'Taylor Reed',
  email: 'taylor@example.com',
  phoneNumber: '2145550101',
  emailVerified: true,
  admin: false,
  blocked: false,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
  hasPrayerRequest: false,
  prayerRequestCount: 0,
}

const newUser = {
  ...existingUser,
  id: 'user-2',
  name: 'Jordan Lee',
  email: 'jordan@example.com',
  phoneNumber: '2145550102',
  emailVerified: false,
}

const SelectStub = defineComponent({
  props: {
    modelValue: String,
    items: Array as PropType<{ label: string; value: string }[]>,
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    return () => h('select', {
      value: props.modelValue ?? '',
      onChange: (event: Event) => {
        emit('update:modelValue', (event.target as HTMLSelectElement).value)
      },
    }, [
      h('option', { value: '' }, 'Select an option'),
      ...(props.items ?? []).map(item =>
        h('option', { value: item.value }, item.label),
      ),
    ])
  },
})

function fillInput(form: HTMLFormElement, selector: string, value: string) {
  const input = form.querySelector<HTMLInputElement>(selector)
  if (!input) throw new Error(`Could not find ${selector}`)
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

describe('Admin dashboard Add User', () => {
  // Test Case 1: Fill out Add User, verify the POST payload, and check
  // that the new user appears after the dashboard fetches the list again.
  it('creates a user and reloads the user list', async () => {
    const savedUsers = [existingUser]
    const getUsers = vi.fn(() => [...savedUsers])
    const postBody = vi.fn()
    const postReached = vi.fn()

    registerEndpoint('/api/users', {
        method: 'GET',
        handler: getUsers,
    })

    registerEndpoint('/api/users/allProgress', () => [])
    registerEndpoint('/api/users/currentUser', () => ({
      ...existingUser,
      id: 'viewer-admin',
      name: 'Test Admin',
      email: 'admin@example.com',
      admin: true,
    }))
    registerEndpoint('/api/users/insert', {
      method: 'POST',
      handler: async event => {
        postReached()
        postBody(await readBody(event))
        savedUsers.push(newUser)
        return { id: newUser.id }
      },
    })

    const wrapper = await mountSuspended(AdminDashboard, {
      attachTo: document.body,
      global: { stubs: { USelect: SelectStub } },
    })

    try {
      expect(postBody).not.toHaveBeenCalled()
      const initialGetCount = getUsers.mock.calls.length

      const root: Element = wrapper.element
      const addButton = Array.from(root.querySelectorAll('button'))
        .find(button => button.textContent?.trim() === 'Add User')

      if (!addButton) throw new Error('Could not find the Add User button')
      addButton.click()

      const form = await vi.waitFor(() => {
        const form = document.querySelector<HTMLFormElement>('#add-user-form')
        if (!form) throw new Error('Could not find the Add User form')
        return form
      })

      fillInput(form, 'input[placeholder="Full name"]', newUser.name)
      fillInput(form, 'input[type="email"]', newUser.email)
      fillInput(form, 'input[type="tel"]', newUser.phoneNumber)

      const [roleSelect, statusSelect] = form.querySelectorAll('select')
      if (!roleSelect || !statusSelect) {
        throw new Error('Could not find the Role and Status fields')
      }

      roleSelect.value = 'user'
      roleSelect.dispatchEvent(new Event('change', { bubbles: true }))
      statusSelect.value = 'non-verified'
      statusSelect.dispatchEvent(new Event('change', { bubbles: true }))

      await nextTick()

      expect(roleSelect.value).toBe('user')
      expect(statusSelect.value).toBe('non-verified')

      const submitButton = Array.from(
        document.querySelectorAll<HTMLButtonElement>('button[type="submit"]'),
        ).find(button => button.form === form)

        if (!submitButton) {
            throw new Error('Could not find the submit button for #add-user-form')
        }

        expect(submitButton.disabled).toBe(false)

        const nativeSubmit = vi.fn()
        form.addEventListener('submit', nativeSubmit, { once: true })

        submitButton.click()

        expect(
          nativeSubmit,
          'Clicking the modal button did not submit #add-user-form',
        ).toHaveBeenCalledTimes(1)

      await vi.waitFor(() => {
        expect(
          postReached,
          `POST /api/users was not reached. Form text: ${form.textContent?.trim()}`,
        ).toHaveBeenCalled()
        expect(postBody).toHaveBeenCalledWith({
          name: newUser.name,
          email: newUser.email,
          phoneNumber: newUser.phoneNumber,
          role: 'user',
          status: 'non-verified',
        })
        expect(getUsers.mock.calls.length).toBeGreaterThan(initialGetCount)
        expect(wrapper.text()).toContain(newUser.email)
      })
    } finally {
      wrapper.unmount()
    }
  })
})