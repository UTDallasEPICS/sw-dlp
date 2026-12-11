// @vitest-environment happy-dom
import { mockComponent, mockNuxtImport } from '@nuxt/test-utils/runtime'
import { flushPromises, mount } from '@vue/test-utils'
import { it, expect, vi } from 'vitest'
import { ref } from 'vue'
import TableOfContents from '../../../app/components/TableOfContents.vue'

const { fetchCatalogue, fetchProgress } = vi.hoisted(() => ({
  fetchCatalogue: vi.fn(),
  fetchProgress: vi.fn(),
}))

mockNuxtImport(
  'useFetch',
  () =>
    (...args: unknown[]) =>
      args[0] === '/api/userlessons' ? fetchProgress(...args) : fetchCatalogue(...args)
)
mockComponent('NuxtLink', () => ({ props: ['to'], template: '<a :href="to"><slot /></a>' }))
mockComponent('IconChevronDown', () => ({ template: '<span />' }))
mockComponent('IconCheckCircle', () => ({ template: '<span />' }))

const numberedChapters = Array.from({ length: 15 }, (_, index) => {
  const number = index + 1
  return {
    title: `Chapter ${number}`,
    slug: `chapter-${number}`,
  }
})

function setCatalogue(chapters: typeof numberedChapters) {
  fetchCatalogue.mockReturnValue({
    data: ref([{ title: 'Course', chapters }]),
    status: ref('success'),
    error: ref(null),
    refresh: vi.fn(),
  })
}

function setProgress(chapters: object[], error: Error | null = null) {
  fetchProgress.mockReturnValue({
    data: ref({ chapters }),
    error: ref(error),
  })
}

async function mountCatalogue() {
  const wrapper = mount({
    components: { TableOfContents },
    template: '<Suspense><TableOfContents /></Suspense>',
  })
  await flushPromises()
  return wrapper
}

it.each(numberedChapters)('shows $title as complete when its progress badge is earned', async (chapter) => {
  setCatalogue([chapter])
  setProgress([{
    slug: chapter.slug,
    name: `Database ${chapter.title}`,
    completed: false,
    badgeEarned: true,
  }])
  const wrapper = await mountCatalogue()

  try {
    expect(wrapper.get('li').classes()).toContain('text-brand-500')
    expect(wrapper.get('li a').attributes('href')).toBe(`/chapters/${chapter.slug}`)
  } finally {
    wrapper.unmount()
  }
})

it.each(numberedChapters)('keeps $title incomplete until its progress badge is earned', async (chapter) => {
  setCatalogue([chapter])
  setProgress([{
    slug: chapter.slug,
    name: `Database ${chapter.title}`,
    completed: true,
    badgeEarned: false,
  }])
  const wrapper = await mountCatalogue()

  try {
    expect(wrapper.get('li').classes()).toContain('text-gray-700')
    expect(wrapper.get('h2 button').attributes('aria-expanded')).toBe('true')
  } finally {
    wrapper.unmount()
  }
})

it('leaves a chapter incomplete when its progress record is missing', async () => {
  setCatalogue([numberedChapters[0]!])
  setProgress([])
  const wrapper = await mountCatalogue()

  try {
    expect(wrapper.get('li').classes()).toContain('text-gray-700')
  } finally {
    wrapper.unmount()
  }
})

it('uses completed progress for non-numbered chapters', async () => {
  const chapter = { title: 'Introduction', slug: 'introduction' }
  setCatalogue([chapter])
  setProgress([{
    slug: chapter.slug,
    name: 'Introduction',
    completed: true,
    badgeEarned: false,
  }])
  const wrapper = await mountCatalogue()

  try {
    expect(wrapper.get('li').classes()).toContain('text-brand-500')
  } finally {
    wrapper.unmount()
  }
})

it('shows a progress error and does not mark chapters complete when progress loading fails', async () => {
  setCatalogue([numberedChapters[0]!])
  setProgress([], new Error('Unavailable'))
  const wrapper = await mountCatalogue()

  try {
    expect(wrapper.get('[role="alert"]').text()).toContain('Unable to load course progress.')
    expect(wrapper.get('li').classes()).toContain('text-gray-700')
  } finally {
    wrapper.unmount()
  }
})
