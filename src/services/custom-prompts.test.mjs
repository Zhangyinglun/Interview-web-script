import { describe, it, expect, vi } from 'vitest'
import {
  buildPromptText,
  getCustomPrompts,
  addPrompt,
  updatePrompt,
  deletePrompt,
} from './custom-prompts.mjs'

describe('buildPromptText', () => {
  it('replaces {{content}} placeholder', () => {
    expect(buildPromptText('Translate: {{content}}', 'hello', 'en')).toBe('Translate: hello')
  })

  it('replaces {{lang}} placeholder', () => {
    expect(buildPromptText('Translate to {{lang}}: {{content}}', 'hi', 'Spanish')).toBe(
      'Translate to Spanish: hi',
    )
  })

  it('replaces multiple occurrences of {{content}}', () => {
    const result = buildPromptText('{{content}} and {{content}}', 'X', 'en')
    expect(result).toBe('X and X')
  })

  it('leaves template unchanged if no placeholders match', () => {
    expect(buildPromptText('No placeholders here.', 'x', 'y')).toBe('No placeholders here.')
  })
})

describe('getCustomPrompts', () => {
  it('returns default prompts when storage is empty', async () => {
    const prompts = await getCustomPrompts()
    expect(prompts).toHaveLength(4)
    expect(prompts[0]).toHaveProperty('id')
    expect(prompts[0]).toHaveProperty('name')
    expect(prompts[0]).toHaveProperty('prompt')
  })

  it('returns stored prompts when storage has data', async () => {
    // Pre-populate via addPrompt (which triggers storage write)
    await addPrompt('TestName', 'TestPrompt')
    const prompts = await getCustomPrompts()
    expect(prompts.some((p) => p.name === 'TestName')).toBe(true)
  })
})

describe('addPrompt', () => {
  it('adds a new prompt and returns it', async () => {
    const result = await addPrompt('My Prompt', 'Do something with {{content}}')
    expect(result).toMatchObject({ name: 'My Prompt', prompt: 'Do something with {{content}}' })
    expect(result.id).toMatch(/^custom-/)
  })

  it('persists the new prompt in storage', async () => {
    await addPrompt('Persist Test', 'prompt text')
    const prompts = await getCustomPrompts()
    expect(prompts.some((p) => p.name === 'Persist Test')).toBe(true)
  })
})

describe('updatePrompt', () => {
  it('updates name and prompt for matching id', async () => {
    const added = await addPrompt('Old Name', 'old prompt')
    await updatePrompt(added.id, 'New Name', 'new prompt')
    const prompts = await getCustomPrompts()
    const updated = prompts.find((p) => p.id === added.id)
    expect(updated.name).toBe('New Name')
    expect(updated.prompt).toBe('new prompt')
  })

  it('does not change other prompts', async () => {
    vi.spyOn(Date, 'now').mockReturnValueOnce(1000).mockReturnValueOnce(2000)
    const a = await addPrompt('A', 'aaa')
    const b = await addPrompt('B', 'bbb')
    await updatePrompt(a.id, 'A-updated', 'aaa-updated')
    const prompts = await getCustomPrompts()
    const bPrompt = prompts.find((p) => p.id === b.id)
    expect(bPrompt.name).toBe('B')
  })
})

describe('deletePrompt', () => {
  it('removes the prompt with matching id', async () => {
    const added = await addPrompt('ToDelete', 'delete me')
    await deletePrompt(added.id)
    const prompts = await getCustomPrompts()
    expect(prompts.find((p) => p.id === added.id)).toBeUndefined()
  })

  it('keeps remaining prompts intact', async () => {
    vi.spyOn(Date, 'now').mockReturnValueOnce(3000).mockReturnValueOnce(4000)
    const a = await addPrompt('Keep', 'keep me')
    const b = await addPrompt('Remove', 'remove me')
    await deletePrompt(b.id)
    const prompts = await getCustomPrompts()
    expect(prompts.find((p) => p.id === a.id)).toBeDefined()
  })
})
