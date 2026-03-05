import { describe, it, expect, vi } from 'vitest'
import { isFirefox } from './is-firefox.mjs'

describe('isFirefox', () => {
  it('returns true when userAgent contains "firefox"', () => {
    vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 Gecko/20100101 Firefox/120.0' })
    expect(isFirefox()).toBe(true)
  })

  it('returns false for Chrome userAgent', () => {
    vi.stubGlobal('navigator', {
      userAgent: 'Mozilla/5.0 Chrome/120.0.0.0 Safari/537.36',
    })
    expect(isFirefox()).toBe(false)
  })

  it('is case-insensitive (FIREFOX uppercase)', () => {
    vi.stubGlobal('navigator', { userAgent: 'FIREFOX/120.0' })
    expect(isFirefox()).toBe(true)
  })
})
