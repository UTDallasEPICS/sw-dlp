// @vitest-environment happy-dom

import { mockComponent, mockNuxtImport } from '@nuxt/test-utils/runtime'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import ChapterPage from '../../../app/pages/chapters/[slug].vue'

const { request, route } = vi.hoisted(() => ({
  request: vi.fn(),
  route: { params: { slug: 'chapter-1' }, query: { step: 'last' } },
}))

const responsesUrl = '/api/chapters/chapter-1/activity-responses'

const questions = [
  {
    id: 'question-1',
    key: 'q1',
    type: 'mcq',
    prompt: 'Which answer is correct?',
    options: [
      { id: 'option-a', label: 'Answer A' },
      { id: 'option-b', label: 'Answer B' },
    ],
    correctOptionId: 'option-b',
  },
  {
    id: 'question-2',
    key: 'q2',
    type: 'short_answer',
    prompt: 'Write one way you can help.',
  },
]

const selectedResponse = {
  questionId: 'question-1',
  selectedOptionId: 'option-b',
  writtenAnswers: null,
}

const writtenResponse = {
  questionId: 'question-2',
  selectedOptionId: null,
  writtenAnswers: ['Listen carefully'],
}

type Response = {
  questionId: string
  selectedOptionId: string | null
  writtenAnswers: string[] | null
}

mockNuxtImport('$fetch', () => request)
mockNuxtImport('useRoute', () => () => route)
mockNuxtImport('useAsyncData', () => () => ({
  data: ref({
    chapter: {
      title: 'Chapter 1',
      videos: [],
      body: { value: [['p', {}, 'Chapter reading']] },
    },
    availableSlugs: ['chapter-1'],
  }),
}))

mockNuxtImport('useFetch', () => (url: string) => ({
  data: ref(
    url.endsWith('/activity-exists')
      ? { hasActivity: true }
      : url.endsWith('/progress')
        ? { completedSteps: ['reading-1'] }
        : url.endsWith('/activity')
          ? { title: 'Chapter Activity', questions }
          : []
  ),
}))

mockComponent('UButton', () => ({ template: '<button><slot /></button>' }))
mockComponent('UIcon', () => ({ template: '<span />' }))

function mountChapter() {
  return mount({
    components: { ChapterPage },
    template: '<Suspense><ChapterPage /></Suspense>',
  })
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
    let savedResponses: Response[] = []

    request.mockReset()
    request.mockImplementation(
      async (url: string, options?: { method: string; body: { responses: Response[] } }) => {
        if (url !== responsesUrl) return null

        if (options?.method === 'POST') {
          savedResponses = options.body.responses
          return {}
        }

        return {
          responses: savedResponses.map((response) => {
            const question = questions.find((item) => item.id === response.questionId)
            return { ...response, key: question?.key, type: question?.type }
          }),
        }
      }
    )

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

  it('selects a multiple-choice answer and saves both answers on submit', async () => {
    const wrapper = await openActivity()
    vi.useFakeTimers()

    await getButton(wrapper, 'Answer B').trigger('click')
    expect(getButton(wrapper, 'Answer B').classes()).toContain('ring-2')
    expect(getButton(wrapper, 'Answer A').classes()).not.toContain('ring-2')

    await wrapper.get('textarea').setValue('  Listen carefully  ')
    await getButton(wrapper, 'Submit Activity').trigger('click')

    expect(request).toHaveBeenCalledWith(responsesUrl, {
      method: 'POST',
      body: {
        mode: 'submit',
        responses: [selectedResponse, writtenResponse],
      },
    })

    await vi.advanceTimersByTimeAsync(0)
    expect(wrapper.text()).toContain('Correct!')
    expect(wrapper.get('textarea').element.disabled).toBe(true)
  })

  it('autosaves the selected answer after 30 seconds without submitting', async () => {
    const wrapper = await openActivity()
    request.mockClear()
    vi.useFakeTimers()

    await getButton(wrapper, 'Answer B').trigger('click')

    await vi.advanceTimersByTimeAsync(29_999)
    expect(request).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(1)
    expect(request).toHaveBeenCalledExactlyOnceWith(responsesUrl, {
      method: 'POST',
      body: {
        mode: 'autosave',
        responses: [selectedResponse],
      },
    })
    expect(wrapper.text()).toContain('Saved at')
    expect(getButton(wrapper, 'Submit Activity').exists()).toBe(true)
  })

  it('loads the submitted answers when the activity is reopened', async () => {
    const wrapper = await openActivity()

    await getButton(wrapper, 'Answer B').trigger('click')
    await wrapper.get('textarea').setValue('Listen carefully')
    await getButton(wrapper, 'Submit Activity').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Correct!')

    wrappers.pop()?.unmount()
    request.mockClear()

    const reopened = await openActivity()

    expect(request).toHaveBeenCalledExactlyOnceWith(responsesUrl)
    expect(getButton(reopened, 'Answer B').classes()).toContain('ring-2')
    expect(getButton(reopened, 'Answer A').classes()).not.toContain('ring-2')
    expect(reopened.get('textarea').element.value).toBe('Listen carefully')
  })
})
