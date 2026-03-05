import { defaults } from 'lodash-es'
import Browser from 'webextension-polyfill'

export const ThemeMode = {
  light: 'Light',
  dark: 'Dark',
  auto: 'Auto',
}

export const openRouterApiModelKeys = [
  'openRouter_anthropic_claude_sonnet4',
  'openRouter_anthropic_claude_3_7_sonnet',
  'openRouter_google_gemini_2_5_pro',
  'openRouter_google_gemini_2_5_flash',
  'openRouter_openai_o3',
  'openRouter_openai_gpt_4_1_mini',
  'openRouter_deepseek_deepseek_chat_v3_0324_free',
  'openRouter_openai_codex_5_3',
  'openRouter_anthropic_claude_opus_4_6',
]

/**
 * @typedef {object} Model
 * @property {string} value
 * @property {string} desc
 */
/**
 * @type {Object.<string,Model>}
 */
export const Models = {
  // OpenRouter
  openRouter_anthropic_claude_sonnet4: {
    value: 'anthropic/claude-sonnet-4',
    desc: 'OpenRouter (Claude Sonnet 4)',
  },
  openRouter_anthropic_claude_3_7_sonnet: {
    value: 'anthropic/claude-3.7-sonnet',
    desc: 'OpenRouter (Claude 3.7 Sonnet)',
  },
  openRouter_google_gemini_2_5_pro: {
    value: 'google/gemini-2.5-pro',
    desc: 'OpenRouter (Gemini 2.5 Pro)',
  },
  openRouter_google_gemini_2_5_flash: {
    value: 'google/gemini-2.5-flash',
    desc: 'OpenRouter (Gemini 2.5 Flash)',
  },
  openRouter_openai_o3: {
    value: 'openai/o3',
    desc: 'OpenRouter (GPT-o3)',
  },
  openRouter_openai_gpt_4_1_mini: {
    value: 'openai/gpt-4.1-mini',
    desc: 'OpenRouter (GPT-4.1 Mini)',
  },
  openRouter_deepseek_deepseek_chat_v3_0324_free: {
    value: 'deepseek/deepseek-chat-v3-0324:free',
    desc: 'OpenRouter (DeepSeek Chat v3 Free)',
  },
  openRouter_openai_codex_5_3: {
    value: 'openai/codex-5.3',
    desc: 'OpenRouter (Codex 5.3)',
  },
  openRouter_anthropic_claude_opus_4_6: {
    value: 'anthropic/claude-opus-4.6',
    desc: 'OpenRouter (Claude Opus 4.6)',
  },
}

/**
 * @typedef {typeof defaultConfig} UserConfig
 */
export const defaultConfig = {
  // 基本
  /** @type {keyof ThemeMode}*/
  themeMode: 'auto',
  /** @type {keyof Models}*/
  modelName: 'openRouter_anthropic_claude_sonnet4',

  preferredLanguage: getNavigatorLanguage(),

  // OpenRouter
  openRouterApiKey: '',

  // API 参数
  maxResponseTokenLength: 2000,
  maxConversationContextLength: 9,
  temperature: 1,
  customModelIds: [],
  hiddenPresetModelKeys: [],
  reasoningEffort: 2,

  // 自定义提示词
  customPrompts: [],
  selectedPromptId: null,

  // UI 设置
  lockWhenAnswer: true,
  answerScrollMargin: 200,
  alwaysPinWindow: false,
  focusAfterAnswer: true,
  allowEscToCloseAll: false,
  selectionToolsNextToInputBox: false,

  // unchangeable
  userLanguage: getNavigatorLanguage(),
}

export function getNavigatorLanguage() {
  const l = navigator.language.toLowerCase()
  if (['zh-hk', 'zh-mo', 'zh-tw', 'zh-cht', 'zh-hant'].includes(l)) return 'zhHant'
  return navigator.language.substring(0, 2)
}

export async function getPreferredLanguageKey() {
  const config = await getUserConfig()
  if (config.preferredLanguage === 'auto') return config.userLanguage
  return config.preferredLanguage
}

/**
 * get user config from local storage
 * @returns {Promise<UserConfig>}
 */
export async function getUserConfig() {
  const options = await Browser.storage.local.get(Object.keys(defaultConfig))
  return defaults(options, defaultConfig)
}

/**
 * set user config to local storage
 * @param {Partial<UserConfig>} value
 */
export async function setUserConfig(value) {
  await Browser.storage.local.set(value)
}
