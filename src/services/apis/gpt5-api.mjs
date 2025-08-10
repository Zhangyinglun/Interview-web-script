import { getUserConfig } from '../../config/index.mjs'
import { isEmpty } from 'lodash-es'
import { pushRecord, setAbortController } from './shared.mjs'
import { getModelValue } from '../../utils/model-name-convert.mjs'
import { getConversationPairs } from '../../utils/get-conversation-pairs.mjs'

// ===== 配置常量 =====
const MODEL = 'gpt-5' // 模型名，可改为 gpt-5-mini 等
const BASE_TIMEOUT_MS = 300_000 // 基础超时（毫秒）

// 为不同reasoning effort设置不同的超时时间
const REASONING_EFFORT_TIMEOUTS = {
  minimal: BASE_TIMEOUT_MS, // 5分钟
  low: BASE_TIMEOUT_MS * 1.5, // 7.5分钟
  medium: BASE_TIMEOUT_MS * 2, // 10分钟
  high: BASE_TIMEOUT_MS * 4, // 20分钟
}

// ===== 公共：将 Responses API 的结果解析为纯文本 =====
function extractAnswerFromResponses(data) {
  // 1) 优先：顶层 output_text（部分服务端会直接返回该字段）
  if (typeof data?.output_text === 'string' && data.output_text.trim()) {
    return data.output_text.trim()
  }

  // 2) 通用：遍历 data.output[*].content[*] 中的文本
  if (Array.isArray(data?.output)) {
    const parts = []
    for (const item of data.output) {
      if (Array.isArray(item?.content)) {
        for (const c of item.content) {
          // 有些实现是 { type: "output_text", text: "..." }
          if ((c.type === 'output_text' || c.type === 'text') && typeof c.text === 'string') {
            parts.push(c.text)
          }
        }
      }
    }
    if (parts.length) return parts.join('\n').trim()
  }

  // 3) 兜底：把 output 序列化给你看，便于自行解析
  if (data?.output) return JSON.stringify(data.output, null, 2)

  // 4) 实在没有就给空
  return ''
}

// ===== 公共：构造请求参数 =====
async function buildRequestPayload(question, session) {
  const config = await getUserConfig()
  const conversationHistory = getConversationPairs(
    session.conversationRecords.slice(-config.maxConversationContextLength),
    false,
  )

  const separator = ':$$%%^^'
  const parts = question.trim().split(separator)

  let input = []

  if (parts.length === 2 && parts[0] && parts[1]) {
    // This is a request from a selection tool with a specific prompt
    input = [
      { role: 'system', content: parts[0].trim() },
      ...conversationHistory,
      { role: 'user', content: parts[1].trim() },
    ]
  } else {
    // This is a normal chat message
    input = [...conversationHistory, { role: 'user', content: question.trim() }]
  }

  return { input }
}

// ===== 公共：统一的 GPT-5 请求函数 =====
async function makeGpt5Request(payload, apiKey, config, signal) {
  const apiUrl = config.customOpenAiApiUrl || 'https://api.openai.com'
  const endpoint = `${apiUrl}/v1/responses`
  const reasoningEffortMap = ['minimal', 'low', 'medium', 'high']
  const currentReasoningEffort = reasoningEffortMap[config.reasoningEffort]

  const body = {
    model: config.model || MODEL,
    input: payload.input,
    reasoning: {
      effort: currentReasoningEffort,
    },
  }

  console.log(`GPT-5 API 请求 - Reasoning Effort: ${currentReasoningEffort}`)
  console.log('请求体:', JSON.stringify(body, null, 2))

  const response = await fetch(endpoint, {
    method: 'POST',
    signal: signal,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  })

  if (!response.ok) {
    const errorText = await response.text()
    let errorData
    try {
      errorData = JSON.parse(errorText)
    } catch {
      errorData = { message: errorText }
    }

    // 添加更详细的错误信息
    const error = new Error(
      !isEmpty(errorData) ? JSON.stringify(errorData) : `${response.status} ${response.statusText}`,
    )
    error.status = response.status
    error.statusText = response.statusText
    error.reasoningEffort = currentReasoningEffort
    error.responseBody = errorData

    throw error
  }

  return await response.json()
}

// ===== 公共：将错误转为中文可读说明（返回一个字符串，直接作为"答案"回显）=====
function explainError(err, extra = {}) {
  const lines = []
  lines.push('【请求失败，已为你分析可能原因】')

  // HTTP 层面信息
  if (extra.isTimeout) {
    const fallbackTimeoutMs = BASE_TIMEOUT_MS
    const timeoutMs =
      typeof extra.timeoutMs === 'number' && extra.timeoutMs > 0
        ? extra.timeoutMs
        : fallbackTimeoutMs
    lines.push(`请求超时：操作超过 ${Math.round(timeoutMs / 1000)} 秒后被中断。`)
    lines.push('提示：使用 "high" 推理模式时，模型需要更多时间思考，这属于正常现象。')
  } else if (typeof extra.status === 'number') {
    lines.push(`HTTP 状态码：${extra.status}`)
  }

  // OpenAI 标准错误结构
  const errObj = extra.parsedBody?.error ?? extra.parsedBody
  const rawMessage =
    errObj?.message ||
    (typeof extra.rawBody === 'string' ? extra.rawBody : '') ||
    (err && (err.message || String(err))) ||
    '（无可用错误信息）'

  // 常见问题归因
  const msg = rawMessage.toLowerCase()
  const hints = []

  if (extra.status === 401 || msg.includes('invalid api key')) {
    hints.push('· 可能未提供或提供了错误的 API Key；请检查 OPENAI_API_KEY 是否正确。')
  }
  if (extra.status === 403 || msg.includes('insufficient_quota') || msg.includes('permission')) {
    hints.push('· 账号权限不足或配额用尽；请检查账户额度与该模型的使用权限。')
  }
  if (extra.status === 404 || (msg.includes('model') && msg.includes('not found'))) {
    hints.push(`· 模型名可能不正确或无权限；当前使用：${MODEL}，请在控制台确认可用模型列表。`)
  }
  if (extra.status === 429) {
    hints.push('· 触发频率/并发/配额限制；可稍后重试或降低请求频率。')
  }
  if (msg.includes('must be verified') && msg.includes('organization')) {
    hints.push('· 组织未完成验证；请在控制台 General 设置中完成 Verify Organization。')
  }
  if (
    msg.includes('unsupported parameter') &&
    (msg.includes('max_tokens') || msg.includes('max_completion_tokens'))
  ) {
    hints.push(
      '· 参数错误：Responses API 请使用 max_output_tokens，不要使用 max_tokens 或 max_completion_tokens。',
    )
  }
  if (msg.includes('stream')) {
    hints.push('· 报错含 stream 相关字样时，可能是不允许流式或组织未验证；当前代码未使用流式。')
  }
  if (!hints.length) {
    hints.push('· 通用排查：检查 API Key/模型名/账户权限/网络连通性；改小 MAX_OUTPUT_TOKENS 再试。')
  }

  lines.push('可能原因：')
  hints.forEach((h) => lines.push(h))

  lines.push('\n原始错误信息：')
  lines.push(typeof rawMessage === 'string' ? rawMessage : JSON.stringify(rawMessage, null, 2))

  // 如果拿到了完整响应体，附上结构，便于你自行检查
  if (extra.parsedBody && typeof extra.parsedBody === 'object') {
    lines.push('\n服务端返回体（结构化展示）：')
    lines.push(JSON.stringify(extra.parsedBody, null, 2))
  }

  return lines.join('\n')
}

// ===== 改造后的简单调用函数 =====
export async function askGpt5(question, session = { conversationRecords: [] }) {
  const config = await getUserConfig()
  const apiKey = config.openaiApiKey

  if (!apiKey) {
    return '【配置错误】OPENAI_API_KEY 未设置'
  }
  if (typeof question !== 'string' || !question.trim()) {
    return '【入参错误】问题必须是非空字符串。'
  }

  const payload = await buildRequestPayload(question, session)

  // 根据reasoning effort动态设置超时时间
  const reasoningEffortMap = ['minimal', 'low', 'medium', 'high']
  const currentReasoningEffort = reasoningEffortMap[config.reasoningEffort]
  const timeoutMs = REASONING_EFFORT_TIMEOUTS[currentReasoningEffort] || BASE_TIMEOUT_MS

  console.log(`设置超时时间: ${timeoutMs / 1000}秒 (${currentReasoningEffort} reasoning effort)`)

  // 超时控制
  const ac = new AbortController()
  const timer = setTimeout(() => ac.abort(), timeoutMs)

  try {
    const data = await makeGpt5Request(payload, apiKey, config, ac.signal)

    // 正常解析回答
    const answer = extractAnswerFromResponses(data)
    // 若服务端没返回可解析文本，给一点指引
    if (!answer) {
      return [
        '【已成功请求，但未解析到文本答案】',
        '可能模型调用返回的是工具调用/结构化内容，请查看下方原始返回体：',
        JSON.stringify(data, null, 2),
      ].join('\n')
    }
    return answer
  } catch (err) {
    // fetch/网络/超时等本地异常
    const isAbort = err?.name === 'AbortError'

    // 如果是超时，提供更详细的说明
    if (isAbort) {
      return [
        `【请求超时】操作超过 ${timeoutMs / 1000} 秒后被中断。`,
        `当前使用 ${currentReasoningEffort} reasoning effort 模式。`,
        '提示：',
        '- minimal/low: 快速响应，适合简单问题',
        '- medium: 平衡速度和思考深度',
        '- high: 需要更长时间深度思考，请耐心等待',
        '',
        '建议：',
        '1. 检查网络连接是否稳定',
        '2. 确认API配额是否充足',
        '3. 如果问题简单，可尝试降低reasoning effort级别',
        '4. 复杂问题建议使用high模式，但需要等待更长时间',
      ].join('\n')
    }

    return explainError(err, {
      isTimeout: isAbort,
      rawBody: String(err?.message || err),
      reasoningEffort: currentReasoningEffort,
      status: err.status,
      responseBody: err.responseBody,
    })
  } finally {
    clearTimeout(timer)
  }
}

// ===== 改造后的符合项目规范的API函数 =====
/**
 * @param {Browser.Runtime.Port} port
 * @param {string} question
 * @param {Session} session
 * @param {string} apiKey
 */
export async function generateAnswersWithGpt5Api(port, question, session, apiKey) {
  const { controller, messageListener, disconnectListener } = setAbortController(port)
  const model = getModelValue(session) || 'gpt-5'

  const config = await getUserConfig()
  // 将模型信息传递给请求函数
  config.model = model

  // 构造请求负载
  const payload = await buildRequestPayload(question, session)

  let answer = ''
  const reasoningEffortMap = ['minimal', 'low', 'medium', 'high']
  const reasoningEffort = reasoningEffortMap[config.reasoningEffort]

  // 根据reasoning effort设置超时
  const timeoutMs = REASONING_EFFORT_TIMEOUTS[reasoningEffort] || BASE_TIMEOUT_MS

  console.log(`GPT-5 API 调用 - Reasoning Effort: ${reasoningEffort}, 超时: ${timeoutMs / 1000}秒`)

  const finish = () => {
    const separator = ':$$%%^^'
    const displayQuestion = question.includes(separator)
      ? question.split(separator)[1].trim()
      : question
    pushRecord(session, displayQuestion, answer, reasoningEffort) // 仅用于 UI/日志
    port.postMessage({ answer: null, done: true, session })
  }

  const cleanupListeners = () => {
    try {
      port.onMessage.removeListener(messageListener)
      port.onDisconnect.removeListener(disconnectListener)
    } catch (e) {
      // ignore
    }
  }

  // 启动时（仅 GPT-5）向前端发送本次请求的超时与开始时间，便于显示倒计时
  try {
    port.postMessage({ meta: 'gpt5_timeout_info', timeoutMs, startedAt: Date.now() })
  } catch (e) {
    // ignore
  }

  try {
    const data = await makeGpt5Request(payload, apiKey, config, controller.signal)
    answer = extractAnswerFromResponses(data)

    if (!answer) {
      answer = '【GPT-5 响应解析失败】\n' + JSON.stringify(data, null, 2)
    }

    // 发送完整答案
    port.postMessage({ answer: answer, done: false, session: null })
    finish()
  } catch (error) {
    cleanupListeners()

    if (error.name === 'AbortError') {
      console.debug('Request aborted due to timeout')
      const errorMessage = [
        `【请求超时】操作超过 ${timeoutMs / 1000} 秒后被中断。`,
        `当前使用 ${reasoningEffort} reasoning effort 模式。`,
        '',
        '可能原因：',
        '1. 网络连接不稳定',
        '2. API响应时间过长',
        '3. 服务器负载过高',
        '',
        '建议：',
        '1. 检查网络连接',
        '2. 稍后重试',
        '3. 如果问题简单，可降低reasoning effort级别',
      ].join('\n')

      port.postMessage({
        answer: errorMessage,
        done: false,
        session: null,
      })
      pushRecord(session, question, errorMessage, 'Error')
      port.postMessage({ answer: null, done: true, session: session })
      return
    }

    console.error('GPT-5 API Error:', error)

    // 发送错误信息作为答案
    const errorMessage = explainError(error, {
      status: error.status,
      rawBody: error.message,
      reasoningEffort: reasoningEffort,
      responseBody: error.responseBody,
    })

    port.postMessage({
      answer: errorMessage,
      done: false,
      session: null,
    })

    pushRecord(session, question, errorMessage, 'Error')
    port.postMessage({ answer: null, done: true, session: session })
  } finally {
    cleanupListeners()
  }
}
