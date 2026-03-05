import { describe, it, expect, vi, beforeEach } from 'vitest'
import { isMobile } from './is-mobile.mjs'

describe('isMobile', () => {
  describe('userAgentData path', () => {
    it('returns true when userAgentData.mobile is true', () => {
      vi.stubGlobal('navigator', { userAgentData: { mobile: true } })
      expect(isMobile()).toBe(true)
    })

    it('returns false when userAgentData.mobile is false', () => {
      vi.stubGlobal('navigator', { userAgentData: { mobile: false } })
      expect(isMobile()).toBe(false)
    })
  })

  describe('regex path (no userAgentData)', () => {
    beforeEach(() => {
      vi.stubGlobal('window', { opera: '' })
    })

    it('returns true for Android mobile userAgent', () => {
      vi.stubGlobal('navigator', {
        userAgentData: null,
        userAgent: 'Mozilla/5.0 (Linux; Android 10; Pixel 4) Mobile Safari/537.36',
        vendor: '',
      })
      expect(isMobile()).toBe(true)
    })

    it('returns true for iPhone userAgent', () => {
      vi.stubGlobal('navigator', {
        userAgentData: null,
        userAgent:
          'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',
        vendor: 'Apple Computer, Inc.',
      })
      expect(isMobile()).toBe(true)
    })

    it('returns false for desktop Chrome userAgent', () => {
      vi.stubGlobal('navigator', {
        userAgentData: null,
        userAgent:
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        vendor: 'Google Inc.',
      })
      expect(isMobile()).toBe(false)
    })
  })
})
