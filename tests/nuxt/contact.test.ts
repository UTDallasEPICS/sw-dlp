// tests/nuxt/contact.test.ts
import { describe, it, expect } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'

import ContactPage from '~/pages/contact.vue'         

describe('Contact Page', () => {
  it('renders the correct heading and contact information', async () => {
    const wrapper = await mountSuspended(ContactPage)
    await flushPromises()

    // Heading
    expect(wrapper.get('h1').text()).toBe('Contact Us')

    // Phone
    expect(wrapper.text()).toContain('(469) 307-8488')
    const phoneLink = wrapper.get('a[href="tel:+14693078488"]')
    expect(phoneLink.text()).toContain('(469) 307-8488')

    // Email
    expect(wrapper.text()).toContain('help@strongerwomen.com')
    const emailLink = wrapper.get('a[href="mailto:help@strongerwomen.com"]')
    expect(emailLink.text()).toContain('help@strongerwomen.com')
  })
})