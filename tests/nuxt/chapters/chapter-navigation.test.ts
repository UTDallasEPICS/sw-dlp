// @vitest-environment happy-dom
import { mockComponent } from '@nuxt/test-utils/runtime'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ChapterFooter from '../../../app/components/ChapterFooter.vue'

mockComponent('UIcon', () => ({ template: '<span />' }))

const steps = [
  { id: 'video', icon: 'video', label: 'Video' },
  { id: 'reading-1', icon: 'book', label: 'Reading' },
  { id: 'activity', icon: 'activity', label: 'Activity' },
]

async function mountFooter(props: Record<string, unknown> = {}) {
  const wrapper = mount(ChapterFooter, {
    props: { chapterTitle: 'Chapter 1', steps, ...props },
  })
  await flushPromises()
  return wrapper
}

describe('chapter navigation', () => {
  it('moves between every step in order', async () => {
    const wrapper = await mountFooter({ modelValue: 'video' })

    await wrapper.get('button[aria-label="Next step"]').trigger('click')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['reading-1'])

    await wrapper.setProps({ modelValue: 'reading-1' })
    await wrapper.get('button[aria-label="Next step"]').trigger('click')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['activity'])

    await wrapper.setProps({ modelValue: 'activity' })
    await wrapper.get('button[aria-label="Previous step"]').trigger('click')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['reading-1'])
  })

  it('changes chapters at the first and last step', async () => {
    const wrapper = await mountFooter({
      modelValue: 'video',
      hasPreviousChapter: true,
      hasNextChapter: true,
    })

    await wrapper.get('button[aria-label="Previous chapter"]').trigger('click')
    expect(wrapper.emitted('previous-chapter')).toHaveLength(1)

    await wrapper.setProps({ modelValue: 'activity' })
    await wrapper.get('button[aria-label="Next chapter"]').trigger('click')
    expect(wrapper.emitted('next-chapter')).toHaveLength(1)
  })

  it('disables chapter navigation at course boundaries', async () => {
    const wrapper = await mountFooter({ modelValue: 'video' })

    expect(wrapper.get('button[aria-label="Previous chapter"]').attributes('disabled')).toBeDefined()
    await wrapper.setProps({ modelValue: 'activity' })
    expect(wrapper.get('button[aria-label="Next chapter"]').attributes('disabled')).toBeDefined()
  })

  it('navigates reading-only chapters without adding a video step', async () => {
    const readingSteps = [
      { id: 'reading-1', icon: 'book', label: 'Reading 1' },
      { id: 'reading-2', icon: 'book', label: 'Reading 2' },
    ]
    const wrapper = await mountFooter({ steps: readingSteps, modelValue: 'reading-1' })

    expect(wrapper.find('button[aria-label="Video"]').exists()).toBe(false)
    await wrapper.get('button[aria-label="Next step"]').trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['reading-2'])
  })
})
