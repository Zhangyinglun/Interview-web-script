import { getUserConfig } from '../../config/index.mjs'
import { pushRecord, setAbortController } from './shared.mjs'

// Timeout policy aligned with existing GPT-5 API
const BASE_TIMEOUT_MS = 300000
const REASONING_EFFORT_TIMEOUTS = {
  minimal: BASE_TIMEOUT_MS,
  low: BASE_TIMEOUT_MS * 1.5,
  medium: BASE_TIMEOUT_MS * 2,
  high: BASE_TIMEOUT_MS * 4,
}

// Guarded port.postMessage
const safePost = (port, payload) => {
  try {
    port.postMessage(payload)
  } catch (_) {
    // ignore
  }
}

// Build Responses API request body
const buildRequestBody = (question, session, config, reasoningEffort) => {
  const body = {
    model: 'gpt-5',
    instructions: 'You are a senior algorithm engineer and LeetCode expert.',
    input: question,
    previous_response_id: session.gpt5PreviousResponseId || undefined,
    text: { verbosity: 'medium' },
    stream: false,
    reasoning: { effort: reasoningEffort },
  }
  return body
}

// Extract answer text from Responses API payload variants
const extractAnswer = (data) => {
  if (typeof data?.output_text === 'string') return data.output_text
  if (typeof data?.response?.output_text === 'string') return data.response.output_text

  let buf = ''
  const output = Array.isArray(data?.output) ? data.output : []
  for (const item of output) {
    if (item?.type === 'message' && Array.isArray(item.content)) {
      for (const part of item.content) {
        if (part?.type === 'output_text' && typeof part.text === 'string') {
          buf += part.text
        } else if (part?.type === 'output_text' && Array.isArray(part.content)) {
          for (const c of part.content) {
            const v = c?.text?.value ?? c?.value ?? ''
            if (typeof v === 'string') buf += v
          }
        }
      }
    } else if (item?.type === 'output_text' && Array.isArray(item.content)) {
      for (const c of item.content) {
        const v = c?.text?.value ?? c?.value ?? ''
        if (typeof v === 'string') buf += v
      }
    }
  }
  return buf
}

const updatePreviousResponseId = (session, data) => {
  if (data?.id) session.gpt5PreviousResponseId = data.id
  else if (data?.response?.id) session.gpt5PreviousResponseId = data.response.id
}

/**
 * GPT-5 via Responses API (non-stream)
 * - Uses config.reasoningEffort (0..3) → effort string
 * - Sends UI timeout meta for countdown banner
 */
export async function generateAnswersWithGpt5ResponsesApi(port, question, session, apiKey) {
  const { controller, cleanController } = setAbortController(port)
  const config = await getUserConfig()
  const apiUrl = config.customOpenAiApiUrl

  safePost(port, { log: 'gpt-5: start generation', session })

  // Compute effort + timeout from numeric config
  const effortMap = ['minimal', 'low', 'medium', 'high']
  const reasoningEffort = effortMap[config?.reasoningEffort] || 'medium'
  const timeoutMs = REASONING_EFFORT_TIMEOUTS[reasoningEffort] || BASE_TIMEOUT_MS

  // Reset previous_response_id if starting fresh
  if (!Array.isArray(session.conversationRecords) || session.conversationRecords.length === 0) {
    delete session.gpt5PreviousResponseId
  }

  // Surface timeout meta for UI countdown
  safePost(port, { meta: 'gpt5_timeout_info', timeoutMs, startedAt: Date.now() })

  const timeoutId = setTimeout(() => controller.abort(new Error('TIMEOUT')), timeoutMs)
  let finished = false

  const finalize = (answer = '', record = true) => {
    if (finished) return
    finished = true
    if (record) {
      try {
        pushRecord(session, question, answer, reasoningEffort)
      } catch (_) {
        // ignore
      }
    }
    safePost(port, { answer: null, done: true, session: record ? session : null })
    try {
      if (typeof cleanController === 'function') cleanController()
    } catch (_) {
      // ignore
    }
    clearTimeout(timeoutId)
  }

  try {
    safePost(port, { log: `gpt-5: sending request to ${apiUrl}/v1/responses` })

    const resp = await fetch(`${apiUrl}/v1/responses`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json',
      },
      body: JSON.stringify(buildRequestBody(question, session, config, reasoningEffort)),
    })

    const data = await resp.json().catch(() => ({}))
    safePost(port, { log: `gpt-5: response received, status ${resp.status}` })

    if (!resp.ok) {
      const hasBody = data && typeof data === 'object' && Object.keys(data).length > 0
      const msg = hasBody ? JSON.stringify(data) : `${resp.status} ${resp.statusText}`
      safePost(port, { error: msg })
      throw new Error(msg)
    }

    const answer = extractAnswer(data) ?? ''
    updatePreviousResponseId(session, data)

    safePost(port, { log: 'gpt-5: sending final answer' })
    safePost(port, { answer, done: false, session: null })
    finalize(answer, true)
  } catch (err) {
    const emsg = err?.message || 'unknown error'
    safePost(port, { log: `gpt-5: caught error: ${emsg}` })

    const aborted = controller?.signal?.aborted
    const reason = controller?.signal?.reason

    if (aborted && reason === undefined) {
      try {
        if (typeof cleanController === 'function') cleanController()
      } catch (_) {
        // ignore
      }
      clearTimeout(timeoutId)
    } else {
      safePost(port, { error: emsg })
      finalize('', false)
    }
    throw err
  }
}
