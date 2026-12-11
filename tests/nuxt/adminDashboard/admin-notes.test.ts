// @vitest-environment nuxt
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mountSuspended, registerEndpoint, mockNuxtImport} from '@nuxt/test-utils/runtime'
import AdminNotes from '../../../app/components/AdminNotes.vue'

// Mocks functions
const mocks = vi.hoisted(() => ({
  toastAdd: vi.fn(),
}))

// useToast() inside AdminNotes
mockNuxtImport('useToast', () => {
  return () => ({
    add: mocks.toastAdd,
  })
})

const sampleNotes = [
  {
    id: 'n1',
    note: 'Follow up next week',
    createdAt: '2026-01-01T10:00:00.000Z',
    updatedAt: '2026-01-01T10:00:00.000Z',
  },
]

describe('AdminNotes', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    // GET history
    registerEndpoint('/api/notes/user/user-1', () => sampleNotes)

    // POST add note
    registerEndpoint('/api/notes', {
      method: 'POST',
      handler: () => ({
        id: 'n2',
        note: 'New note',
        createdAt: '2026-01-02T10:00:00.000Z',
        updatedAt: '2026-01-02T10:00:00.000Z',
      }),
    })
  })

  // Test Case 1: checks the card title and the "admins only" helper text
  it('renders the Notes heading and helper text', async () => {
    const wrapper = await mountSuspended(AdminNotes, {
      props: { userId: 'user-1', userName: 'Charvisree' },
    })

    expect(wrapper.text()).toContain('Notes')
    expect(wrapper.text()).toContain('Only admins can see these notes.')
  })

  // Test Case 2: checks the two main action buttons are visible
  it('shows View Notes History and Add Notes buttons', async () => {
    const wrapper = await mountSuspended(AdminNotes, {
      props: { userId: 'user-1', userName: 'Charvisree' },
    })

    expect(wrapper.text()).toContain('View Notes History')
    expect(wrapper.text()).toContain('Add Notes')
  })

  // Test Case 3: opens history, component fetches notes, notes text appears
  it('loads and shows notes after opening history', async () => {
    const wrapper = await mountSuspended(AdminNotes, {
      props: { userId: 'user-1', userName: 'Charvisree' },
      attachTo: document.body,
    })

    // Open history modal (same label as the button)
    const historyBtn = wrapper
      .findAll('button')
      .find((b) => b.text().includes('View Notes History'))
    expect(historyBtn).toBeTruthy()
    await historyBtn!.trigger('click')

    await vi.waitFor(() => {
      expect(document.body.textContent).toContain('Follow up next week')
    })
  })

  // Test Case 4: Same as Case 3, but API returns [] --> empty state message   
  it('shows empty state when there are no notes', async () => {
    registerEndpoint('/api/notes/user/user-1', () => [])

    const wrapper = await mountSuspended(AdminNotes, {
      props: { userId: 'user-1', userName: 'Charvisree' },
      attachTo: document.body,
    })

    const historyBtn = wrapper
      .findAll('button')
      .find((b) => b.text().includes('View Notes History'))
    await historyBtn!.trigger('click')

    await vi.waitFor(() => {
      expect(document.body.textContent).toContain('No notes yet.')
    })
  })

  // Test Case 5: opens add notes modal; save should stay disabled while textarea is empty
  it('disables Save note when the textarea is empty', async () => {
    const wrapper = await mountSuspended(AdminNotes, {
      props: { userId: 'user-1', userName: 'Charvisree' },
      attachTo: document.body,
    })

    const addBtn = wrapper.findAll('button').find((b) => b.text().includes('Add Notes'))
    await addBtn!.trigger('click')

    await vi.waitFor(() => {
      const saveBtn = Array.from(document.body.querySelectorAll('button')).find((b) =>
        (b.textContent ?? '').includes('Save note')
      )
      expect(saveBtn).toBeTruthy()
      // disabled can be the attribute or the boolean property
      expect(
        saveBtn!.hasAttribute('disabled') ||
          (saveBtn as HTMLButtonElement).disabled === true
      ).toBe(true)
    })
  })
})
