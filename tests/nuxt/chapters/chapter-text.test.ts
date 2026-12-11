// @vitest-environment happy-dom
import { mockComponent, mockNuxtImport } from '@nuxt/test-utils/runtime'
import { flushPromises, mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { h, ref } from 'vue'
import ChapterPage from '../../../app/pages/chapters/[slug].vue'

const { route } = vi.hoisted(() => ({
  route: { params: { slug: 'chapter-1' }, query: {} as { step?: string } },
}))

mockNuxtImport('useRoute', () => () => route)
mockNuxtImport('useAsyncData', () => () => ({
  data: ref({
    chapter: {
      title: 'Chapter 1',
      videos: [],
      body: {
        value: [
          ['p', {}, 'Opening reading text'],
          ['p', {}, '<--next-->'],
          ['p', {}, 'Second reading page text'],
        ],
      },
    },
    availableSlugs: ['chapter-1'],
  }),
}))
mockNuxtImport('useFetch', () => () => ({ data: ref(null) }))
mockNuxtImport('$fetch', () => vi.fn())
mockNuxtImport('navigateTo', () => vi.fn())
mockComponent('ContentRenderer', () => ({
  props: ['value'],
  setup(props: { value: { body: { value: Array<[string, object, string]> } } }) {
    return () =>
      h(
        'div',
        props.value.body.value.map((node) => h('p', node[2]))
      )
  },
}))
mockComponent('UButton', () => ({ template: '<button><slot /></button>' }))
mockComponent('UIcon', () => ({ template: '<span />' }))

it('renders each chapter text page as the learner navigates through it', async () => {
  const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  const wrapper = mount({
    components: { ChapterPage },
    template: '<Suspense><ChapterPage /></Suspense>',
  })

  try {
    await flushPromises()
    expect(wrapper.text()).toContain('Opening reading text')
    expect(wrapper.text()).not.toContain('Second reading page text')

    await wrapper.get('button[aria-label="Next step"]').trigger('click')
    expect(wrapper.text()).toContain('Second reading page text')
    expect(wrapper.text()).not.toContain('Opening reading text')

    await wrapper.get('button[aria-label="Previous step"]').trigger('click')
    expect(wrapper.text()).toContain('Opening reading text')
    expect(wrapper.text()).not.toContain('Second reading page text')
  } finally {
    wrapper.unmount()
    scroll.mockRestore()
  }
})

it('opens directly on the final reading page when requested', async () => {
  route.query.step = 'last'
  const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  const wrapper = mount({
    components: { ChapterPage },
    template: '<Suspense><ChapterPage /></Suspense>',
  })

  try {
    await flushPromises()
    expect(wrapper.text()).toContain('Second reading page text')
    expect(wrapper.text()).not.toContain('Opening reading text')
    expect(wrapper.text()).not.toContain('<--next-->')
  } finally {
    wrapper.unmount()
    scroll.mockRestore()
    delete route.query.step
  }
})
