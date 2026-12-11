// tests/nuxt/resources.test.ts
import { describe, it, expect } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'

import ResourcesPage from '~/pages/resources.vue' 

describe('Emergency Resources Page', () => {
    it('renders the heading and emergency callout', async () => {
      const wrapper = await mountSuspended(ResourcesPage)
      await flushPromises()
  
      expect(wrapper.get('h1').text()).toBe('Emergency Resources')
      expect(wrapper.text()).toContain('If you are in immediate danger in the U.S.')
      expect(wrapper.get('a[href="tel:911"]').text()).toContain('911')
    })
  
    it('renders all support hotlines with correct numbers and links', async () => {
      const wrapper = await mountSuspended(ResourcesPage)
      await flushPromises()
  
      const expectedHotlines = [
        {
          name: 'National Domestic Violence Hotline',
          number: '1-800-799-7233',
          href: 'tel:+18007997233',
        },
        {
          name: '988 Suicide & Crisis Lifeline',
          number: '988',
          href: 'tel:988?oai_link_source=model_response_hotline',
        },
        {
          name: 'National Sexual Assault Hotline',
          number: '1-800-656-4673',
          href: 'tel:+18006564673',
        },
        {
          name: 'National Human Trafficking Hotline',
          number: '1-888-373-7888',
          href: 'tel:+18883737888',
        },
        {
          name: 'Love Is Respect (Teen Dating Abuse Helpline)',
          number: '1-866-331-9474',
          href: 'tel:+18663319474',
        },
      ]
  
      for (const hotline of expectedHotlines) {
        // Name is visible
        expect(wrapper.text()).toContain(hotline.name)
  
        // Correct tel: link exists and shows the number
        const link = wrapper.get(`a[href="${hotline.href}"]`)
        expect(link.text()).toContain(hotline.number)
      }
    })
  
    it('renders the text option for Love Is Respect', async () => {
      const wrapper = await mountSuspended(ResourcesPage)
      await flushPromises()
  
      // The SMS link
      const smsLink = wrapper.get('a[href="sms:22522"]')
      expect(smsLink.text()).toMatch(/Text LOVEIS to 22522/i)
    })
  })