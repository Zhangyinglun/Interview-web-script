import Browser from 'webextension-polyfill'
import { generateAnswersWithOpenRouterApi } from '../services/apis/openrouter-api.mjs'
import '../_locales/i18n'
import { openUrl } from '../utils/open-url'
import { registerPortListener } from '../services/wrappers.mjs'

async function executeApi(session, port, config) {
  await generateAnswersWithOpenRouterApi(port, session.question, session, config.openRouterApiKey)
}

Browser.runtime.onMessage.addListener(async (message) => {
  switch (message.type) {
    case 'NEW_URL': {
      await Browser.tabs.create({
        url: message.data.url,
        pinned: message.data.pinned,
      })
      break
    }
    case 'ACTIVATE_URL':
      await Browser.tabs.update(message.data.tabId, { active: true })
      break
    case 'OPEN_URL':
      openUrl(message.data.url)
      break
    case 'FETCH': {
      try {
        const response = await fetch(message.data.input, message.data.init)
        const text = await response.text()
        return [
          {
            body: text,
            status: response.status,
            statusText: response.statusText,
            headers: Object.fromEntries(response.headers),
          },
          null,
        ]
      } catch (error) {
        return [null, error]
      }
    }
  }
})

registerPortListener(async (session, port, config) => await executeApi(session, port, config))
