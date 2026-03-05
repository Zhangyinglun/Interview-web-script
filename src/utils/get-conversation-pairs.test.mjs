import { describe, it, expect } from 'vitest'
import { getConversationPairs } from './get-conversation-pairs.mjs'

describe('getConversationPairs', () => {
  const records = [
    { question: 'Hello', answer: 'Hi there' },
    { question: 'How are you?', answer: 'Fine, thanks!' },
  ]

  describe('chat mode (isCompletion = false)', () => {
    it('returns array of {role, content} objects', () => {
      const result = getConversationPairs(records, false)
      expect(result).toEqual([
        { role: 'user', content: 'Hello' },
        { role: 'assistant', content: 'Hi there' },
        { role: 'user', content: 'How are you?' },
        { role: 'assistant', content: 'Fine, thanks!' },
      ])
    })

    it('returns empty array for empty records', () => {
      expect(getConversationPairs([], false)).toEqual([])
    })

    it('returns two entries per record', () => {
      const result = getConversationPairs(records, false)
      expect(result).toHaveLength(records.length * 2)
    })
  })

  describe('completion mode (isCompletion = true)', () => {
    it('returns formatted string with Human/AI labels', () => {
      const result = getConversationPairs(records, true)
      expect(result).toBe('Human: Hello\nAI: Hi there\nHuman: How are you?\nAI: Fine, thanks!\n')
    })

    it('returns empty string for empty records', () => {
      expect(getConversationPairs([], true)).toBe('')
    })

    it('returns a string (not an array)', () => {
      expect(typeof getConversationPairs(records, true)).toBe('string')
    })
  })
})
