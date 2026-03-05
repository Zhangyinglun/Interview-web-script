import { describe, it, expect } from 'vitest'
import { parseIntWithClamp } from './parse-int-with-clamp.mjs'

describe('parseIntWithClamp', () => {
  it('returns parsed integer for valid input', () => {
    expect(parseIntWithClamp('5', 0, 0, 10)).toBe(5)
  })

  it('returns defaultValue for NaN input', () => {
    expect(parseIntWithClamp('abc', 3, 0, 10)).toBe(3)
  })

  it('returns defaultValue for empty string', () => {
    expect(parseIntWithClamp('', 7, 0, 10)).toBe(7)
  })

  it('clamps to max when value exceeds upper bound', () => {
    expect(parseIntWithClamp('20', 0, 0, 10)).toBe(10)
  })

  it('clamps to min when value is below lower bound', () => {
    expect(parseIntWithClamp('-5', 0, 0, 10)).toBe(0)
  })

  it('accepts exact boundary values', () => {
    expect(parseIntWithClamp('0', 5, 0, 10)).toBe(0)
    expect(parseIntWithClamp('10', 5, 0, 10)).toBe(10)
  })

  it('truncates float input', () => {
    expect(parseIntWithClamp('3.9', 0, 0, 10)).toBe(3)
  })

  it('handles numeric input directly', () => {
    expect(parseIntWithClamp(7, 0, 0, 10)).toBe(7)
  })
})
