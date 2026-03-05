import { describe, it, expect } from 'vitest'
import { parseFloatWithClamp } from './parse-float-with-clamp.mjs'

describe('parseFloatWithClamp', () => {
  it('returns parsed float for valid input', () => {
    expect(parseFloatWithClamp('3.14', 0, 0, 10)).toBeCloseTo(3.14)
  })

  it('returns defaultValue for NaN input', () => {
    expect(parseFloatWithClamp('abc', 1.5, 0, 10)).toBe(1.5)
  })

  it('returns defaultValue for empty string', () => {
    expect(parseFloatWithClamp('', 0.5, 0, 10)).toBe(0.5)
  })

  it('clamps to max when value exceeds upper bound', () => {
    expect(parseFloatWithClamp('11.5', 0, 0, 10)).toBe(10)
  })

  it('clamps to min when value is below lower bound', () => {
    expect(parseFloatWithClamp('-1.5', 0, 0, 10)).toBe(0)
  })

  it('accepts exact boundary values', () => {
    expect(parseFloatWithClamp('0.0', 5, 0, 10)).toBe(0)
    expect(parseFloatWithClamp('10.0', 5, 0, 10)).toBe(10)
  })

  it('preserves float precision within bounds', () => {
    expect(parseFloatWithClamp('0.1', 0, 0, 1)).toBeCloseTo(0.1)
  })

  it('handles numeric input directly', () => {
    expect(parseFloatWithClamp(2.5, 0, 0, 10)).toBe(2.5)
  })
})
