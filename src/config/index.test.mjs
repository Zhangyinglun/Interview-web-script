import { describe, it, expect, vi } from 'vitest'

// Mock i18next before importing config (config imports t from i18next at module level)
vi.mock('i18next', () => ({ t: (key) => key }))

// Mock model-name-convert before importing config (config imports from it at module level)
vi.mock('../utils/model-name-convert.mjs', () => ({
  isInApiModeGroup: () => false,
  isUsingModelName: () => false,
  modelNameToDesc: (name) => name,
}))

import { getNavigatorLanguage, getUserConfig, setUserConfig } from './index.mjs'

// getNavigatorLanguage reads navigator.language at CALL time, so we just stub navigator per test

describe('getNavigatorLanguage', () => {
  it('maps zh-TW to zhHant', () => {
    vi.stubGlobal('navigator', {
      language: 'zh-TW',
      userAgent: '',
      vendor: '',
      userAgentData: null,
    })
    expect(getNavigatorLanguage()).toBe('zhHant')
  })

  it('maps zh-HK to zhHant', () => {
    vi.stubGlobal('navigator', {
      language: 'zh-HK',
      userAgent: '',
      vendor: '',
      userAgentData: null,
    })
    expect(getNavigatorLanguage()).toBe('zhHant')
  })

  it('maps zh-MO to zhHant', () => {
    vi.stubGlobal('navigator', {
      language: 'zh-MO',
      userAgent: '',
      vendor: '',
      userAgentData: null,
    })
    expect(getNavigatorLanguage()).toBe('zhHant')
  })

  it('maps en-US to en', () => {
    vi.stubGlobal('navigator', {
      language: 'en-US',
      userAgent: '',
      vendor: '',
      userAgentData: null,
    })
    expect(getNavigatorLanguage()).toBe('en')
  })

  it('maps zh-CN to zh', () => {
    vi.stubGlobal('navigator', {
      language: 'zh-CN',
      userAgent: '',
      vendor: '',
      userAgentData: null,
    })
    expect(getNavigatorLanguage()).toBe('zh')
  })

  it('maps fr-FR to fr', () => {
    vi.stubGlobal('navigator', {
      language: 'fr-FR',
      userAgent: '',
      vendor: '',
      userAgentData: null,
    })
    expect(getNavigatorLanguage()).toBe('fr')
  })
})

describe('getUserConfig', () => {
  it('returns config merged with defaults when storage is empty', async () => {
    const config = await getUserConfig()
    expect(config.themeMode).toBe('auto')
    expect(config.modelName).toBe('openRouter_anthropic_claude_sonnet4')
  })

  it('merges stored values over defaults', async () => {
    await setUserConfig({ themeMode: 'dark' })
    const config = await getUserConfig()
    expect(config.themeMode).toBe('dark')
  })
})

describe('setUserConfig', () => {
  it('persists value retrievable by getUserConfig', async () => {
    await setUserConfig({ openRouterApiKey: 'sk-test-key' })
    const config = await getUserConfig()
    expect(config.openRouterApiKey).toBe('sk-test-key')
  })
})
