import { describe, it, expect, vi } from 'vitest'
import { isEdge } from './is-edge.mjs'

describe('isEdge', () => {
  it('returns true when userAgent contains "edg"', () => {
    vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 Edg/120.0.0.0' })
    expect(isEdge()).toBe(true)
  })

  it('returns false for Chrome userAgent', () => {
    vi.stubGlobal('navigator', {
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    })
    expect(isEdge()).toBe(false)
  })

  it('is case-insensitive (EDG uppercase)', () => {
    vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 EDG/120.0.0.0' })
    expect(isEdge()).toBe(true)
  })
})
