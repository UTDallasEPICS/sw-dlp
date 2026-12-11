// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import VideoPlayer from '../../../app/components/VideoPlayer.vue'

interface PlayerOptions {
  videoId: string
  events: {
    onStateChange: (event: { data: number }) => void
  }
}

interface TestWindow extends Window {
  YT?: {
    Player: new (host: Element, options: PlayerOptions) => { destroy: () => void }
  }
  onYouTubeIframeAPIReady?: () => void
}

const testWindow = window as TestWindow
let wrapper: ReturnType<typeof mount> | undefined
let originalReady: (() => void) | undefined

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  delete testWindow.YT
  if (originalReady) testWindow.onYouTubeIframeAPIReady = originalReady
  else delete testWindow.onYouTubeIframeAPIReady
  document.querySelector('script[src="https://www.youtube.com/iframe_api"]')?.remove()
})

describe('YouTube video player', () => {
  it('initializes the selected video and reports playback as interaction', () => {
    let playerOptions: PlayerOptions | undefined
    const destroy = vi.fn()

    class FakePlayer {
      constructor(_host: Element, options: PlayerOptions) {
        playerOptions = options
        return { destroy } as FakePlayer
      }

      destroy = destroy
    }

    testWindow.YT = { Player: FakePlayer }
    wrapper = mount(VideoPlayer, {
      props: {
        videoUrl: 'https://www.youtube.com/watch?v=sample-video',
        videoTitle: 'Sample video',
      },
    })

    expect(wrapper.get('[aria-label="Sample video"]').attributes('aria-label')).toBe('Sample video')
    expect(playerOptions?.videoId).toBe('sample-video')

    playerOptions?.events.onStateChange({ data: 2 })
    expect(wrapper.emitted('interacted')).toBeUndefined()
    playerOptions?.events.onStateChange({ data: 1 })
    expect(wrapper.emitted('interacted')).toHaveLength(1)

    wrapper.unmount()
    wrapper = undefined
    expect(destroy).toHaveBeenCalledOnce()
  })

  it('loads the iframe API once and initializes after its ready callback', () => {
    let playerOptions: PlayerOptions | undefined
    class FakePlayer {
      constructor(_host: Element, options: PlayerOptions) {
        playerOptions = options
      }

      destroy() {}
    }
    originalReady = testWindow.onYouTubeIframeAPIReady
    const appendScript = vi
      .spyOn(document.head, 'appendChild')
      .mockImplementation((node) => node)

    wrapper = mount(VideoPlayer, {
      props: {
        videoUrl: 'https://youtu.be/short-video',
        videoTitle: 'Short video',
      },
    })

    expect(appendScript).toHaveBeenCalledOnce()
    expect(appendScript.mock.calls[0]?.[0]).toMatchObject({
      src: 'https://www.youtube.com/iframe_api',
    })
    appendScript.mockRestore()

    testWindow.YT = { Player: FakePlayer }
    testWindow.onYouTubeIframeAPIReady?.()
    expect(playerOptions?.videoId).toBe('short-video')
  })

  it('reuses an existing API script and calls the previous ready handler', () => {
    let playerOptions: PlayerOptions | undefined
    class FakePlayer {
      constructor(_host: Element, options: PlayerOptions) {
        playerOptions = options
      }

      destroy() {}
    }

    originalReady = testWindow.onYouTubeIframeAPIReady
    const previousReady = vi.fn()
    testWindow.onYouTubeIframeAPIReady = previousReady
    const existingScript = document.createElement('script')
    const findElement = document.querySelector.bind(document)
    const querySelector = vi.spyOn(document, 'querySelector').mockImplementation((selector) => {
      if (selector === 'script[src="https://www.youtube.com/iframe_api"]') return existingScript
      return findElement(selector)
    })
    const appendScript = vi.spyOn(document.head, 'appendChild')

    try {
      wrapper = mount(VideoPlayer, {
        props: {
          videoUrl: 'https://www.youtube.com/embed/embed-video',
          videoTitle: 'Embedded video',
        },
      })

      expect(appendScript).not.toHaveBeenCalled()
      testWindow.YT = { Player: FakePlayer }
      testWindow.onYouTubeIframeAPIReady?.()
      expect(previousReady).toHaveBeenCalledOnce()
      expect(playerOptions?.videoId).toBe('embed-video')
    } finally {
      querySelector.mockRestore()
      appendScript.mockRestore()
    }
  })
})
