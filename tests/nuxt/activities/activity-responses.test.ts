// @vitest-environment happy-dom

import { mockComponent, mockNuxtImport } from '@nuxt/test-utils/runtime'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import ChapterPage from '../../../app/pages/chapters/[slug].vue'

const request = vi.hoisted(() => vi.fn())
const url = '/api/chapters/chapter-1/activity-responses'
const selected = { questionId: 'one', selectedOptionId: 'b', writtenAnswers: null }
const written = { questionId: 'two', selectedOptionId: null, writtenAnswers: ['Listen carefully'] }
const questions = [
  {
    id: 'one',
    key: 'q1',
    type: 'mcq',
    prompt: 'Which answer is correct?',
    options: [{ id: 'a', label: 'Answer A' }, { id: 'b', label: 'Answer B' }],
    correctOptionId: 'b',
  },
  { id: 'two', key: 'q2', type: 'short_answer', prompt: 'How can you help?' },
]

mockNuxtImport('$fetch', () => request)
mockNuxtImport('useRoute', () => () => ({
  params: { slug: 'chapter-1' },
  query: { step: 'last' },
}))
mockNuxtImport('useAsyncData', () => () => ({
  data: ref({
    chapter: { title: 'Chapter 1', videos: [], body: { value: [['p', {}, 'Reading']] } },
    availableSlugs: ['chapter-1'],
  }),
}))
mockNuxtImport('useFetch', () => (path: string) => ({
  data: ref(path.endsWith('/activity-exists') ? { hasActivity: true }
    : path.endsWith('/progress') ? { completedSteps: ['reading-1'] }
    : path.endsWith('/activity') ? { title: 'Chapter Activity', questions }
    : []),
}))
mockComponent('UButton', () => ({ template: '<button><slot /></button>' }))
mockComponent('UIcon', () => ({ template: '<span />' }))

function mountChapter() {
  return mount({ components: { ChapterPage }, template: '<Suspense><ChapterPage /></Suspense>' })
}

type ChapterWrapper = ReturnType<typeof mountChapter>

function getButton(wrapper: ChapterWrapper, label: string) {
  const button = wrapper.findAll('button').find((item) => item.text() === label)
  if (!button) throw new Error(`Button "${label}" was not found`)
  return button
}

describe('Activity responses', () => {
  const wrappers: ChapterWrapper[] = []

  async function openActivity() {
    const wrapper = mountChapter()
    wrappers.push(wrapper)
    await flushPromises()
    return wrapper
  }

  beforeEach(() => {
    let responses: (typeof selected | typeof written)[] = []
    request.mockReset()
    request.mockImplementation(async (path, options) => {
      if (path !== url) return null
      if (options?.method === 'POST') {
        responses = options.body.responses
        return {}
      }
      return { responses }
    })
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  })

  afterEach(() => {
    for (const wrapper of wrappers.splice(0)) wrapper.unmount()
    if (vi.isFakeTimers()) {
      vi.clearAllTimers()
      vi.useRealTimers()
    }
    vi.restoreAllMocks()
  })

  it('highlights the selected answer and saves both answers on submit', async () => {
    const wrapper = await openActivity()
    vi.useFakeTimers()

    await getButton(wrapper, 'Answer B').trigger('click')
    expect(getButton(wrapper, 'Answer B').classes()).toContain('ring-2')
    expect(getButton(wrapper, 'Answer A').classes()).not.toContain('ring-2')
    await wrapper.get('textarea').setValue('  Listen carefully  ')
    await getButton(wrapper, 'Submit Activity').trigger('click')
    await vi.advanceTimersByTimeAsync(0)

    expect(request).toHaveBeenCalledWith(url, {
      method: 'POST',
      body: { mode: 'submit', responses: [selected, written] },
    })
    expect(wrapper.text()).toContain('Correct!')
    expect(wrapper.get('textarea').element.disabled).toBe(true)
  })

  it('requires a written answer before submitting', async () => {
    const wrapper = await openActivity()
    request.mockClear()
    vi.useFakeTimers()

    await getButton(wrapper, 'Answer B').trigger('click')
    await wrapper.get('textarea').setValue('   ')
    await getButton(wrapper, 'Submit Activity').trigger('click')

    expect(wrapper.text()).toContain('Please answer question q2.')
    expect(request).not.toHaveBeenCalled()
  })

  it('keeps both answers after a failed submission and saves them on retry', async () => {
    const wrapper = await openActivity()
    request.mockClear()
    request.mockRejectedValueOnce(new Error('Server error'))
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.useFakeTimers()

    await getButton(wrapper, 'Answer B').trigger('click')
    await wrapper.get('textarea').setValue('Listen carefully')
    await getButton(wrapper, 'Submit Activity').trigger('click')
    await vi.advanceTimersByTimeAsync(0)

    expect(logError).toHaveBeenCalledWith('Activity save failed:', expect.any(Error))
    expect(wrapper.get('[role="alert"]').text()).toBe('Unable to save your answers. Please try again.')
    expect(getButton(wrapper, 'Answer B').classes()).toContain('ring-2')
    expect(wrapper.get('textarea').element.value).toBe('Listen carefully')

    await getButton(wrapper, 'Submit Activity').trigger('click')
    await vi.advanceTimersByTimeAsync(0)

    const submission = {
      method: 'POST',
      body: { mode: 'submit', responses: [selected, written] },
    }
    expect(request).toHaveBeenCalledTimes(2)
    expect(request).toHaveBeenNthCalledWith(1, url, submission)
    expect(request).toHaveBeenNthCalledWith(2, url, submission)
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Correct!')
  })

  it('autosaves an incomplete activity after 30 seconds', async () => {
    const wrapper = await openActivity()
    request.mockClear()
    vi.useFakeTimers()

    await getButton(wrapper, 'Answer B').trigger('click')
    await vi.advanceTimersByTimeAsync(29_999)
    expect(request).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(1)

    expect(request).toHaveBeenCalledExactlyOnceWith(url, {
      method: 'POST',
      body: { mode: 'autosave', responses: [selected] },
    })
    expect(wrapper.text()).toContain('Saved at')
    expect(getButton(wrapper, 'Submit Activity').element.disabled).toBe(false)
  })

  it('restarts the autosave timer when the answer changes', async () => {
    const wrapper = await openActivity()
    request.mockClear()
    vi.useFakeTimers()

    await getButton(wrapper, 'Answer A').trigger('click')
    await vi.advanceTimersByTimeAsync(20_000)
    await getButton(wrapper, 'Answer B').trigger('click')
    await vi.advanceTimersByTimeAsync(29_999)
    expect(request).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(1)
    expect(request).toHaveBeenCalledExactlyOnceWith(url, {
      method: 'POST',
      body: { mode: 'autosave', responses: [selected] },
    })
  })

  it('leaves the fields empty when the API has no saved answers', async () => {
    const wrapper = await openActivity()

    expect(request).toHaveBeenCalledExactlyOnceWith(url)
    expect(getButton(wrapper, 'Answer A').classes()).not.toContain('ring-2')
    expect(getButton(wrapper, 'Answer B').classes()).not.toContain('ring-2')
    expect(wrapper.get('textarea').element.value).toBe('')
  })

  it('restores both submitted answers when reopening the activity', async () => {
    const wrapper = await openActivity()

    await getButton(wrapper, 'Answer B').trigger('click')
    await wrapper.get('textarea').setValue('Listen carefully')
    await getButton(wrapper, 'Submit Activity').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Correct!')

    wrappers.pop()?.unmount()
    request.mockClear()
    const reopened = await openActivity()

    expect(request).toHaveBeenCalledExactlyOnceWith(url)
    expect(getButton(reopened, 'Answer B').classes()).toContain('ring-2')
    expect(getButton(reopened, 'Answer A').classes()).not.toContain('ring-2')
    expect(reopened.get('textarea').element.value).toBe('Listen carefully')
  })
})
