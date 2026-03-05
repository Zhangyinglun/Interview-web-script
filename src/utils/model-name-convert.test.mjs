import { describe, it, expect, vi } from 'vitest'

vi.mock('../config/index.mjs', () => ({
  Models: {
    gpt4: { value: 'gpt-4', desc: 'GPT-4' },
    claude3: { value: 'claude-3-opus', desc: 'Claude 3 Opus' },
  },
  ModelGroups: {},
  ModelMode: {},
  AlwaysCustomGroups: [],
}))

import {
  modelNameToDesc,
  getModelValue,
  modelNameToValue,
  isCustomModelName,
} from './model-name-convert.mjs'

describe('modelNameToDesc', () => {
  it('returns desc for known model key', () => {
    expect(modelNameToDesc('gpt4')).toBe('GPT-4')
  })

  it('returns desc for another known key', () => {
    expect(modelNameToDesc('claude3')).toBe('Claude 3 Opus')
  })

  it('returns modelName itself for completely unknown key (no hyphen)', () => {
    // no hyphen → not a custom model name → desc stays as modelName
    expect(modelNameToDesc('unknownmodel')).toBe('unknownmodel')
  })

  it('returns desc using provided t() function', () => {
    const tSpy = (key) => `[${key}]`
    expect(modelNameToDesc('gpt4', tSpy)).toBe('[GPT-4]')
  })
})

describe('modelNameToValue', () => {
  it('returns value for known model key', () => {
    expect(modelNameToValue('gpt4')).toBe('gpt-4')
  })

  it('returns custom part for custom model name (has hyphen)', () => {
    // 'unknown-custom' → isCustomModelName=true → returns part after first '-'
    expect(modelNameToValue('unknown-custom')).toBe('custom')
  })

  it('returns the full name for plain unknown model (no hyphen)', () => {
    expect(modelNameToValue('plainmodel')).toBe('plainmodel')
  })
})

describe('getModelValue', () => {
  it('returns value for known model key via modelName', () => {
    expect(getModelValue({ modelName: 'gpt4' })).toBe('gpt-4')
  })

  it('returns full name for unknown model without hyphen', () => {
    expect(getModelValue({ modelName: 'plainmodel' })).toBe('plainmodel')
  })
})

describe('isCustomModelName', () => {
  it('returns true for model name with hyphen', () => {
    expect(isCustomModelName('gpt4-fast')).toBe(true)
  })

  it('returns false for model name without hyphen', () => {
    expect(isCustomModelName('gpt4')).toBe(false)
  })

  it('returns false for empty string', () => {
    expect(isCustomModelName('')).toBe(false)
  })

  it('returns false for null/undefined', () => {
    expect(isCustomModelName(null)).toBe(false)
    expect(isCustomModelName(undefined)).toBe(false)
  })
})
