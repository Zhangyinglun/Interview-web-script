import { describe, it, expect } from 'vitest'
import { pushRecord, getChatSystemPromptBase } from './shared.mjs'

describe('getChatSystemPromptBase', () => {
  it('returns a non-empty string', async () => {
    const result = await getChatSystemPromptBase()
    expect(typeof result).toBe('string')
    expect(result.length).toBeGreaterThan(0)
  })

  it('mentions assistant in the prompt', async () => {
    const result = await getChatSystemPromptBase()
    expect(result.toLowerCase()).toContain('assistant')
  })
})

describe('pushRecord', () => {
  function makeSession(records = [], isRetry = false) {
    return { conversationRecords: records, isRetry }
  }

  it('appends a new record to empty session', () => {
    const session = makeSession()
    pushRecord(session, 'q1', 'a1')
    expect(session.conversationRecords).toHaveLength(1)
    expect(session.conversationRecords[0]).toMatchObject({ question: 'q1', answer: 'a1' })
  })

  it('appends a new record without retry', () => {
    const session = makeSession([{ question: 'q1', answer: 'a1' }], false)
    pushRecord(session, 'q2', 'a2')
    expect(session.conversationRecords).toHaveLength(2)
  })

  it('overwrites last record answer on retry with same question', () => {
    const session = makeSession([{ question: 'q1', answer: 'old' }], true)
    pushRecord(session, 'q1', 'new')
    expect(session.conversationRecords).toHaveLength(1)
    expect(session.conversationRecords[0].answer).toBe('new')
  })

  it('appends new record on retry with different question', () => {
    const session = makeSession([{ question: 'q1', answer: 'a1' }], true)
    pushRecord(session, 'q2', 'a2')
    expect(session.conversationRecords).toHaveLength(2)
  })

  it('stores reasoningEffort on new record', () => {
    const session = makeSession()
    pushRecord(session, 'q', 'a', 'medium')
    expect(session.conversationRecords[0].reasoningEffort).toBe('medium')
  })

  it('updates reasoningEffort on retry overwrite', () => {
    const session = makeSession([{ question: 'q', answer: 'a', reasoningEffort: 'low' }], true)
    pushRecord(session, 'q', 'a2', 'high')
    expect(session.conversationRecords[0].reasoningEffort).toBe('high')
  })
})
