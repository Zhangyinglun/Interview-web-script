import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('i18next', () => ({
  t: (key) => `[${key}]`,
}))

vi.mock('../utils/model-name-convert.mjs', () => ({
  modelNameToDesc: (name) => `Desc(${name})`,
  apiModeToModelName: (apiMode) => `${apiMode.groupName}-${apiMode.customName}`,
}))

vi.mock('../config/index.mjs', () => ({
  getUserConfig: vi.fn(async () => ({ modelName: 'gpt4' })),
  getNavigatorLanguage: () => 'en',
  Models: {},
  ModelGroups: {},
  ModelMode: {},
  AlwaysCustomGroups: [],
  defaultConfig: {},
  ThemeMode: {},
}))

import { handlePortError } from './wrappers.mjs'

function makePort() {
  return { postMessage: vi.fn() }
}

describe('handlePortError', () => {
  let port

  beforeEach(() => {
    port = makePort()
  })

  it.each([
    ['maximum context length exceeded', '[Exceeded maximum context length]'],
    ['message you submitted was too long by 100 tokens', '[Exceeded maximum context length]'],
  ])('posts context-length error: "%s"', (message, expectedLabel) => {
    handlePortError({}, port, new Error(message))
    expect(port.postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ error: expect.stringContaining(expectedLabel) }),
    )
  })

  it.each([
    ['CaptchaChallenge required', '[Bing CaptchaChallenge]'],
    ['CAPTCHA verification needed', '[Bing CaptchaChallenge]'],
  ])('posts captcha error: "%s"', (message, expectedLabel) => {
    handlePortError({}, port, new Error(message))
    expect(port.postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ error: expect.stringContaining(expectedLabel) }),
    )
  })

  it('posts quota exceeded error', () => {
    handlePortError({}, port, new Error('exceeded your current quota, please check your plan'))
    expect(port.postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ error: expect.stringContaining('[Exceeded quota]') }),
    )
  })

  it('posts rate limit error', () => {
    handlePortError({}, port, new Error('Rate limit reached for model'))
    expect(port.postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ error: expect.stringContaining('[Rate limit]') }),
    )
  })

  it('posts UNAUTHORIZED for expired token', () => {
    handlePortError({}, port, new Error('authentication token has expired'))
    expect(port.postMessage).toHaveBeenCalledWith({ error: 'UNAUTHORIZED' })
  })

  it('does not post anything for aborted error', () => {
    handlePortError({}, port, new Error('The user aborted a request'))
    expect(port.postMessage).not.toHaveBeenCalled()
  })

  it('posts raw message for generic error', () => {
    handlePortError({}, port, new Error('Something went wrong'))
    expect(port.postMessage).toHaveBeenCalledWith({ error: 'Something went wrong' })
  })

  it('posts JSON stringified error when no message property', () => {
    const err = { code: 42, reason: 'unknown' }
    handlePortError({}, port, err)
    expect(port.postMessage).toHaveBeenCalledWith({ error: JSON.stringify(err) })
  })
})
