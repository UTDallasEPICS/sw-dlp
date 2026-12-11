// @vitest-environment happy-dom
import { mockComponent, mockNuxtImport } from '@nuxt/test-utils/runtime'
import { flushPromises, mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { ref } from 'vue'
import ChapterPage from '../../../app/pages/chapters/[slug].vue'

const { route, savedSteps } = vi.hoisted(() => ({
  route: { params: { slug: 'chapter-1' }, query: {} as { step?: string } },
  savedSteps: ['video', 'reading-1'],
}))

mockNuxtImport('useRoute', () => () => route)
mockNuxtImport('useAsyncData', () => () => ({
  data: ref({
    chapter: {
      title: 'Chapter 1',
      videos: [{ videoUrl: 'https://youtu.be/video-1', videoTitle: 'Chapter video' }],
      body: { value: [['p', {}, 'Chapter reading']] },
    },
    availableSlugs: ['chapter-1'],
  }),
}))
mockNuxtImport('useFetch', () => (url: string) => ({
  data: ref(url.endsWith('/progress') ? { completedSteps: savedSteps } : null),
}))
mockNuxtImport('$fetch', () => vi.fn())
mockNuxtImport('navigateTo', () => vi.fn())
mockComponent('VideoPlayer', () => ({ template: '<div aria-label="Chapter video" />' }))
mockComponent('ContentRenderer', () => ({ template: '<div />' }))
mockComponent('UButton', () => ({ template: '<button><slot /></button>' }))
mockComponent('UIcon', () => ({ template: '<span />' }))

it('restores saved watched-video and read-page completion state', async () => {
  const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  const wrapper = mount({
    components: { ChapterPage },
    template: '<Suspense><ChapterPage /></Suspense>',
  })

  try {
    await flushPromises()
    expect(wrapper.get('button[aria-label="Video"]').classes()).toContain('border-brand-400')

    await wrapper.get('button[aria-label="Reading"]').trigger('click')
    expect(wrapper.get('button[aria-label="Reading"]').classes()).toContain('border-brand-400')
    expect(wrapper.findAll('button').some((button) => button.text() === 'Reading completed')).toBe(true)
  } finally {
    wrapper.unmount()
    scroll.mockRestore()
  }
})

it('keeps a reading page incomplete when only the video was previously watched', async () => {
  savedSteps.splice(0, savedSteps.length, 'video')
  const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  const wrapper = mount({
    components: { ChapterPage },
    template: '<Suspense><ChapterPage /></Suspense>',
  })

  try {
    await flushPromises()
    expect(wrapper.get('button[aria-label="Video"]').classes()).toContain('border-brand-400')
    await wrapper.get('button[aria-label="Reading"]').trigger('click')
    expect(wrapper.get('button[aria-label="Reading"]').classes()).toContain('border-brand-600')
    expect(wrapper.findAll('button').some((button) => button.text() === 'Scroll to finish reading')).toBe(true)
  } finally {
    wrapper.unmount()
    scroll.mockRestore()
    savedSteps.splice(0, savedSteps.length, 'video', 'reading-1')
  }
})
