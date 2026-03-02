import { defaults } from 'lodash-es'
import Browser from 'webextension-polyfill'
import {
  isInApiModeGroup,
  isUsingModelName,
  modelNameToDesc,
} from '../utils/model-name-convert.mjs'
import { t } from 'i18next'

export const ThemeMode = {
  light: 'Light',
  dark: 'Dark',
  auto: 'Auto',
}

// Kept for Phase 8 cleanup (still referenced by GeneralPart.jsx)
export const TriggerMode = {
  always: 'Always',
  questionMark: 'When query ends with question mark (?)',
  manually: 'Manually',
}

// Kept for Phase 8 cleanup (still referenced by GeneralPart.jsx and model-name-convert.mjs)
export const ModelMode = {
  balanced: 'Balanced',
  creative: 'Creative',
  precise: 'Precise',
  fast: 'Fast',
}

export const openRouterApiModelKeys = [
  'openRouter_anthropic_claude_sonnet4',
  'openRouter_anthropic_claude_3_7_sonnet',
  'openRouter_google_gemini_2_5_pro',
  'openRouter_google_gemini_2_5_flash',
  'openRouter_openai_o3',
  'openRouter_openai_gpt_4_1_mini',
  'openRouter_deepseek_deepseek_chat_v3_0324_free',
]

// Kept for Phase 8 cleanup (bingWebModelKeys still referenced by wrappers.mjs and ConversationCard via isUsingBingWebModel)
const bingWebModelKeys = ['bingFree4', 'bingFreeSydney']
// Kept for Phase 8 cleanup (claudeWebModelKeys still referenced by wrappers.mjs via isUsingClaudeWebModel)
const claudeWebModelKeys = ['claude2WebFree']

// Kept for Phase 8 cleanup (still referenced by GeneralPart.jsx via isUsing* functions)
const chatgptApiModelKeys = [
  'chatgptApi35',
  'chatgptApi35_16k',
  'chatgptApi35_1106',
  'chatgptApi35_0125',
  'chatgptApi4o_128k',
  'chatgptApi4oLatest',
  'chatgptApi4oMini',
  'chatgptApi4_8k',
  'chatgptApi4_8k_0613',
  'chatgptApi4_32k',
  'chatgptApi4_32k_0613',
  'chatgptApi4_128k',
  'chatgptApi4_128k_preview',
  'chatgptApi4_128k_1106_preview',
  'chatgptApi4_128k_0125_preview',
  'chatgptApi4_1',
  'chatgptApi4_1_mini',
  'chatgptApi4_1_nano',
]
const gptApiModelKeys = ['gptApiInstruct', 'gptApiDavinci']
const customApiModelKeys = ['customModel']
const ollamaApiModelKeys = ['ollamaModel']
const azureOpenAiApiModelKeys = ['azureOpenAi']
const claudeApiModelKeys = [
  'claude12Api',
  'claude2Api',
  'claude21Api',
  'claude3HaikuApi',
  'claude3SonnetApi',
  'claude3OpusApi',
  'claude35SonnetApi',
  'claude35HaikuApi',
  'claude37SonnetApi',
  'claudeOpus4Api',
  'claudeSonnet4Api',
]
const chatglmApiModelKeys = ['chatglmTurbo', 'chatglm4', 'chatglmEmohaa', 'chatglmCharGLM3']
const githubThirdPartyApiModelKeys = ['waylaidwandererApi']
const moonshotApiModelKeys = [
  'moonshot_k2',
  'moonshot_kimi_latest',
  'moonshot_v1_8k',
  'moonshot_v1_32k',
  'moonshot_v1_128k',
]
const deepSeekApiModelKeys = ['deepseek_chat', 'deepseek_reasoner']
const aimlApiModelKeys = [
  'aiml_anthropic_claude_opus_4',
  'aiml_anthropic_claude_sonnet_4',
  'aiml_claude_3_7_sonnet_20250219',
  'aiml_google_gemini_2_5_pro_preview_05_06',
  'aiml_google_gemini_2_5_flash_preview',
  'aiml_openai_o3_2025_04_16',
  'aiml_openai_gpt_4_1_2025_04_14',
  'aiml_deepseek_deepseek_chat',
  'aiml_moonshot_kimi_k2_preview',
]

// Kept for Phase 8 cleanup (still referenced by ApiModes.jsx)
export const AlwaysCustomGroups = [
  'ollamaApiModelKeys',
  'customApiModelKeys',
  'azureOpenAiApiModelKeys',
]
export const CustomUrlGroups = ['customApiModelKeys']
export const CustomApiKeyGroups = ['customApiModelKeys']

// Kept for Phase 8 cleanup (still referenced by ApiModes.jsx and model-name-convert.mjs)
export const ModelGroups = {
  openRouterApiModelKeys: {
    value: openRouterApiModelKeys,
    desc: 'OpenRouter (API)',
  },
}

/**
 * @typedef {object} Model
 * @property {string} value
 * @property {string} desc
 */
/**
 * @type {Object.<string,Model>}
 */
export const Models = {
  // Bing (kept for Phase 8 — wrappers.mjs and ConversationCard still reference bingFree4/bingFreeSydney)
  bingFree4: { value: '', desc: 'Bing (Web, GPT-4)' },
  bingFreeSydney: { value: '', desc: 'Bing (Web, GPT-4, Sydney)' },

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
}

for (const modelName in Models) {
  if (isUsingMultiModeModel({ modelName }))
    for (const mode in ModelMode) {
      const key = `${modelName}-${mode}`
      Models[key] = {
        value: mode,
        desc: modelNameToDesc(key, t),
      }
    }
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
  apiMode: null,

  preferredLanguage: getNavigatorLanguage(),

  // OpenRouter
  openRouterApiKey: '',

  // API 参数
  maxResponseTokenLength: 2000,
  maxConversationContextLength: 9,
  temperature: 1,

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
  apiModes: Object.keys(Models),
}

export function getNavigatorLanguage() {
  const l = navigator.language.toLowerCase()
  if (['zh-hk', 'zh-mo', 'zh-tw', 'zh-cht', 'zh-hant'].includes(l)) return 'zhHant'
  return navigator.language.substring(0, 2)
}

// Kept for Phase 8 cleanup (still referenced by wrappers.mjs and ConversationCard)
export function isUsingBingWebModel(configOrSession) {
  return isInApiModeGroup(bingWebModelKeys, configOrSession)
}

// Kept for Phase 8 cleanup (still referenced by GeneralPart.jsx)
export function isUsingMultiModeModel(configOrSession) {
  return isInApiModeGroup(bingWebModelKeys, configOrSession)
}

// Kept for Phase 8 cleanup (still referenced by wrappers.mjs)
export function isUsingClaudeWebModel(configOrSession) {
  return isInApiModeGroup(claudeWebModelKeys, configOrSession)
}

// Kept for Phase 8 cleanup (still referenced by GeneralPart.jsx)
export function isUsingOpenAiApiModel(configOrSession) {
  return isUsingChatgptApiModel(configOrSession) || isUsingGptCompletionApiModel(configOrSession)
}

function isUsingChatgptApiModel(configOrSession) {
  return isInApiModeGroup(chatgptApiModelKeys, configOrSession)
}

function isUsingGptCompletionApiModel(configOrSession) {
  return isInApiModeGroup(gptApiModelKeys, configOrSession)
}

// Kept for Phase 8 cleanup (still referenced by GeneralPart.jsx)
export function isUsingClaudeApiModel(configOrSession) {
  return isInApiModeGroup(claudeApiModelKeys, configOrSession)
}

// Kept for Phase 8 cleanup (still referenced by GeneralPart.jsx)
export function isUsingMoonshotApiModel(configOrSession) {
  return isInApiModeGroup(moonshotApiModelKeys, configOrSession)
}

// Kept for Phase 8 cleanup (still referenced by GeneralPart.jsx)
export function isUsingDeepSeekApiModel(configOrSession) {
  return isInApiModeGroup(deepSeekApiModelKeys, configOrSession)
}

export function isUsingOpenRouterApiModel(configOrSession) {
  return isInApiModeGroup(openRouterApiModelKeys, configOrSession)
}

// Kept for Phase 8 cleanup (still referenced by GeneralPart.jsx)
export function isUsingAimlApiModel(configOrSession) {
  return isInApiModeGroup(aimlApiModelKeys, configOrSession)
}

// Kept for Phase 8 cleanup (still referenced by GeneralPart.jsx)
export function isUsingChatGLMApiModel(configOrSession) {
  return isInApiModeGroup(chatglmApiModelKeys, configOrSession)
}

// Kept for Phase 8 cleanup (still referenced by GeneralPart.jsx)
export function isUsingOllamaApiModel(configOrSession) {
  return isInApiModeGroup(ollamaApiModelKeys, configOrSession)
}

// Kept for Phase 8 cleanup (still referenced by GeneralPart.jsx)
export function isUsingAzureOpenAiApiModel(configOrSession) {
  return isInApiModeGroup(azureOpenAiApiModelKeys, configOrSession)
}

// Kept for Phase 8 cleanup (still referenced by GeneralPart.jsx)
export function isUsingGithubThirdPartyApiModel(configOrSession) {
  return isInApiModeGroup(githubThirdPartyApiModelKeys, configOrSession)
}

// Kept for Phase 8 cleanup (still referenced by GeneralPart.jsx)
export function isUsingCustomModel(configOrSession) {
  return isInApiModeGroup(customApiModelKeys, configOrSession)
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

// Kept for Phase 8 cleanup (still referenced by wrappers.mjs)
export async function setAccessToken(accessToken) {
  await setUserConfig({ accessToken, tokenSavedOn: Date.now() })
}

const TOKEN_DURATION = 30 * 24 * 3600 * 1000

// Kept for Phase 8 cleanup (still referenced by wrappers.mjs)
export async function clearOldAccessToken() {
  const duration = Date.now() - (await getUserConfig()).tokenSavedOn
  if (duration > TOKEN_DURATION) {
    await setAccessToken('')
  }
}

// Kept for Phase 8 cleanup (still referenced by model-name-convert.mjs via isUsingModelName)
export { isUsingModelName }
