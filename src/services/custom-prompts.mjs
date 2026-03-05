import Browser from 'webextension-polyfill'

const DEFAULT_PROMPTS = [
  {
    id: 'default-analyze',
    name: '分析页面内容',
    prompt: '请分析以下内容的核心观点和主要信息：\n\n{{content}}',
    createdAt: '2024-01-01T00:00:00.000Z',
  },
  {
    id: 'default-translate',
    name: '翻译',
    prompt: '请将以下内容翻译成{{lang}}，只提供翻译结果：\n\n{{content}}',
    createdAt: '2024-01-01T00:00:00.000Z',
  },
  {
    id: 'default-summary',
    name: '总结',
    prompt: '请用简洁的语言总结以下内容的要点：\n\n{{content}}',
    createdAt: '2024-01-01T00:00:00.000Z',
  },
  {
    id: 'default-explain',
    name: '解释',
    prompt: '请用简单易懂的方式解释以下内容：\n\n{{content}}',
    createdAt: '2024-01-01T00:00:00.000Z',
  },
]

export async function getCustomPrompts() {
  const { customPrompts } = await Browser.storage.local.get('customPrompts')
  if (!customPrompts || customPrompts.length === 0) {
    await saveCustomPrompts(DEFAULT_PROMPTS)
    return DEFAULT_PROMPTS
  }
  return customPrompts
}

export async function saveCustomPrompts(prompts) {
  await Browser.storage.local.set({ customPrompts: prompts })
}

export async function addPrompt(name, prompt) {
  const prompts = await getCustomPrompts()
  const newPrompt = {
    id: `custom-${Date.now()}`,
    name,
    prompt,
    createdAt: new Date().toISOString(),
  }
  await saveCustomPrompts([...prompts, newPrompt])
  return newPrompt
}

export async function updatePrompt(id, name, prompt) {
  const prompts = await getCustomPrompts()
  const updated = prompts.map((p) => (p.id === id ? { ...p, name, prompt } : p))
  await saveCustomPrompts(updated)
}

export async function deletePrompt(id) {
  const prompts = await getCustomPrompts()
  await saveCustomPrompts(prompts.filter((p) => p.id !== id))
}

export function buildPromptText(promptTemplate, content, lang) {
  return promptTemplate.replace(/\{\{content\}\}/g, content).replace(/\{\{lang\}\}/g, lang)
}
