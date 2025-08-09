import { generateAnswersWithChatgptApiCompat } from './openai-api.mjs'

/**
 * @param {Browser.Runtime.Port} port
 * @param {string} question
 * @param {Session} session
 * @param {string} apiKey
 */
export async function generateAnswersWithOpenRouterApi(port, question, session, apiKey) {
  const baseUrl = 'https://openrouter.ai/api/v1'
  return generateAnswersWithChatgptApiCompat(baseUrl, port, question, session, apiKey, {
    stream: false,
  })
}
