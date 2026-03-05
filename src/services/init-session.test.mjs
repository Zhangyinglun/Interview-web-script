import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('uuid', () => ({
  v4: () => 'test-uuid-1234',
}))

vi.mock('../utils/model-name-convert.mjs', () => ({
  modelNameToDesc: (name) => `Desc(${name})`,
  apiModeToModelName: (apiMode) => `${apiMode.groupName}-${apiMode.customName}`,
}))

vi.mock('i18next', () => ({
  t: (key) => key,
}))

import { initSession } from './init-session.mjs'

describe('initSession', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2024-01-15T12:00:00.000Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('returns session with stable uuid', () => {
    const session = initSession()
    expect(session.sessionId).toBe('test-uuid-1234')
  })

  it('uses fixed timestamps', () => {
    const session = initSession()
    expect(session.createdAt).toBe('2024-01-15T12:00:00.000Z')
    expect(session.updatedAt).toBe('2024-01-15T12:00:00.000Z')
  })

  it('sets default values when called with no args', () => {
    const session = initSession()
    expect(session.question).toBeNull()
    expect(session.conversationRecords).toEqual([])
    expect(session.sessionName).toBeNull()
    expect(session.modelName).toBeNull()
    expect(session.aiName).toBeNull()
    expect(session.autoClean).toBe(false)
    expect(session.isRetry).toBe(false)
  })

  it('sets question and sessionName when provided', () => {
    const session = initSession({ question: 'Hello?', sessionName: 'My Chat' })
    expect(session.question).toBe('Hello?')
    expect(session.sessionName).toBe('My Chat')
  })

  it('resolves aiName from modelNameToDesc when modelName is given', () => {
    const session = initSession({ modelName: 'gpt4' })
    expect(session.aiName).toBe('Desc(gpt4)')
    expect(session.modelName).toBe('gpt4')
  })

  it('resolves aiName via apiModeToModelName when apiMode is given', () => {
    const apiMode = { groupName: 'openRouter', customName: 'gpt-4' }
    const session = initSession({ apiMode })
    expect(session.aiName).toBe('Desc(openRouter-gpt-4)')
    expect(session.apiMode).toBe(apiMode)
  })

  it('uses provided conversationRecords', () => {
    const records = [{ question: 'q', answer: 'a' }]
    const session = initSession({ conversationRecords: records })
    expect(session.conversationRecords).toBe(records)
  })

  it('sets autoClean when provided', () => {
    const session = initSession({ autoClean: true })
    expect(session.autoClean).toBe(true)
  })
})
