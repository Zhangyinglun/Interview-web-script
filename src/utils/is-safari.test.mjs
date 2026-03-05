import { describe, it, expect, vi } from 'vitest'
import { isSafari } from './is-safari.mjs'

describe('isSafari', () => {
  it('returns true when vendor is Apple Computer, Inc.', () => {
    vi.stubGlobal('navigator', { vendor: 'Apple Computer, Inc.' })
    expect(isSafari()).toBe(true)
  })

  it('returns false for Google vendor', () => {
    vi.stubGlobal('navigator', { vendor: 'Google Inc.' })
    expect(isSafari()).toBe(false)
  })

  it('returns false for empty vendor string', () => {
    vi.stubGlobal('navigator', { vendor: '' })
    expect(isSafari()).toBe(false)
  })
})
