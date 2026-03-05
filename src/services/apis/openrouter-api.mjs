import { getUserConfig } from '../../config/index.mjs'
import { generateAnswersWithChatgptApiCompat } from './openai-api.mjs'

/**
 * @param {Browser.Runtime.Port} port
 * @param {string} question
 * @param {Session} session
 * @param {string} apiKey
 */
export async function generateAnswersWithOpenRouterApi(port, question, session, apiKey) {
  const config = await getUserConfig()
  const baseUrl = 'https://openrouter.ai/api/v1'

  const effortMap = ['low', 'medium', 'high']
  const extraBody = {
    reasoning: { effort: effortMap[config.reasoningEffort] },
  }

  return generateAnswersWithChatgptApiCompat(baseUrl, port, question, session, apiKey, extraBody)
}
