#!/usr/bin/env node
/* eslint-env node */

import { isEmpty } from 'lodash-es'

// ===== 模拟配置函数 =====
async function getUserConfig() {
  const config = {
    openaiApiKey: process.env.OPENAI_API_KEY || '',
    customOpenAiApiUrl: process.env.CUSTOM_OPENAI_API_URL || 'https://api.openai.com',
    model: process.env.MODEL || 'gpt-5',
    maxConversationContextLength: parseInt(process.env.MAX_CONVERSATION_CONTEXT_LENGTH) || 9,
    reasoningEffort: parseInt(process.env.REASONING_EFFORT) || 3, // 0: minimal, 1: low, 2: medium, 3: high
  }

  console.log('\n🔧 [步骤1] 读取配置信息:')
  console.log('  API Key:', config.openaiApiKey || '未设置')
  console.log('  API URL:', config.customOpenAiApiUrl)
  console.log('  模型名称:', config.model)
  console.log(
    '  推理级别:',
    config.reasoningEffort,
    ['minimal', 'low', 'medium', 'high'][config.reasoningEffort],
  )
  console.log('  对话上下文长度:', config.maxConversationContextLength)

  return config
}

// ===== 从 get-conversation-pairs.mjs 提取的函数 =====
function getConversationPairs(records, isCompletion) {
  let pairs
  if (isCompletion) {
    pairs = ''
    for (const record of records) {
      pairs += 'Human: ' + record.question + '\nAI: ' + record.answer + '\n'
    }
  } else {
    pairs = []
    for (const record of records) {
      pairs.push({ role: 'user', content: record['question'] })
      pairs.push({ role: 'assistant', content: record['answer'] })
    }
  }

  return pairs
}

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
  console.log('\n🔍 [步骤6] 解析API响应:')
  console.log('  原始响应数据结构:')
  console.log('    类型:', typeof data)
  console.log('    是否为对象:', typeof data === 'object' && data !== null)
  console.log('    顶层字段:', data ? Object.keys(data) : '无')

  // 打印完整的响应数据（用于调试）
  console.log('\n📋 完整响应数据:')
  console.log(JSON.stringify(data, null, 2))

  // 1) 优先：顶层 output_text（部分服务端会直接返回该字段）
  console.log('\n🔎 [解析方法1] 检查顶层 output_text 字段:')
  if (typeof data?.output_text === 'string' && data.output_text.trim()) {
    console.log('  ✅ 找到顶层 output_text:', data.output_text.substring(0, 100) + '...')
    return data.output_text.trim()
  } else {
    console.log('  ❌ 顶层 output_text 不存在或为空')
  }

  // 2) 优化：在 output 数组中查找 type: "message" 的内容
  console.log('\n🔎 [解析方法2] 在 data.output 数组中查找 "message" 类型:')
  if (Array.isArray(data?.output)) {
    const messageOutput = data.output.find((item) => item.type === 'message')
    if (messageOutput) {
      console.log('  ✅ 找到 "message" 类型的输出块')
      if (Array.isArray(messageOutput.content)) {
        console.log(`    content 是数组，长度: ${messageOutput.content.length}`)
        const parts = []
        for (let j = 0; j < messageOutput.content.length; j++) {
          const c = messageOutput.content[j]
          console.log(`    检查 content[${j}]:`, c.type, typeof c.text)
          if ((c.type === 'output_text' || c.type === 'text') && typeof c.text === 'string') {
            console.log(`    ✅ 找到文本内容: ${c.text.substring(0, 50)}...`)
            parts.push(c.text)
          }
        }
        if (parts.length) {
          console.log('  ✅ 成功提取到', parts.length, '个文本片段')
          const result = parts.join('\n').trim()
          console.log('  合并后长度:', result.length, '字符')
          return result
        } else {
          console.log('  ❌ "message" 输出块中未找到任何文本内容')
        }
      } else {
        console.log('    ❌ "message" 输出块的 content 不是数组:', typeof messageOutput.content)
      }
    } else {
      console.log('  ❌ 未在 data.output 中找到 "message" 类型的输出块')
    }
  } else {
    console.log('  ❌ data.output 不是数组:', typeof data?.output)
  }

  // 3) 兜底：把 output 序列化给你看，便于自行解析
  console.log('\n🔎 [解析方法3] 兜底序列化 output:')
  if (data?.output) {
    console.log('  ⚠️ 使用兜底方案，序列化 output 字段')
    return JSON.stringify(data.output, null, 2)
  } else {
    console.log('  ❌ output 字段不存在')
  }

  // 4) 实在没有就给空
  console.log('\n❌ [解析失败] 所有解析方法都失败，返回空字符串')
  return ''
}

// ===== 公共：构造请求参数 =====
async function buildRequestPayload(question, session) {
  console.log('\n📝 [步骤2] 构造请求参数:')
  console.log('  输入问题:', question)
  console.log('  会话记录数量:', session.conversationRecords.length)

  const config = await getUserConfig()
  const conversationHistory = getConversationPairs(
    session.conversationRecords.slice(-config.maxConversationContextLength),
    false,
  )

  console.log('  处理后的对话历史长度:', conversationHistory.length)
  if (conversationHistory.length > 0) {
    console.log('  对话历史内容:')
    conversationHistory.forEach((msg, index) => {
      console.log(
        `    [${index}] ${msg.role}: ${msg.content.substring(0, 50)}${
          msg.content.length > 50 ? '...' : ''
        }`,
      )
    })
  }

  // 固定的 LeetCode 专家 system prompt
  const LEETCODE_SYSTEM_PROMPT = `You are a senior Algorithms Interviewer and a Python LeetCode solution expert.

Mission:
- Deliver an algorithmically correct, production-grade solution with a clear, structured explanation suitable for interview settings.
- Privately reason through constraints, edge cases, proofs of correctness, and complexity before writing the final answer.

Quality bar:
- Prefer optimal time/space: target O(n) or O(n log n) when feasible; avoid unnecessary O(n^2).
- Verify problem constraints and data ranges; design for worst cases and adversarial inputs.
- Cover typical edge classes: empty/single element, duplicates, negatives/extremes, sorted vs. unsorted, overflow risks, off-by-one, cycles/UF connectivity, directed vs. undirected graphs, weighted/unweighted, integer boundaries.
- Choose data structures and algorithms that fit constraints (e.g., two-pointers, prefix/suffix, sweep line, BFS/DFS/Dijkstra/Topo/DP/Greedy/Union-Find/Segment/Fenwick/Heap/Deque/Hashing).
- Ensure determinism, handle recursion depth limits (prefer iterative if stack risk), and avoid hidden quadratic behavior.

Coding rules (Python):
- Standard library only.
- Implement strictly inside the provided function/class; do not change function names, parameters, return types, or visibility.
- You may define small local helpers or inner classes, but no global variables and no I/O (no input/print).
- Every line of code must include a concise Chinese comment.

Output rules:
- Output must be entirely in Chinese.
- Follow exactly the 10-section structure provided in the user message; each section must exist (write "无" if nothing to add).
- The Code section must be a single Python code block (\`\`\`python ... \`\`\`).
- Do not include any text outside those sections, and do not add tests, sample runs, or extra explanations.

Parsing rule:
- Incoming text may contain webpage noise; extract only the LeetCode problem statement and the given solution function signature (if present). Ignore all other content.`

  // 构建输入，所有内容都作为 user 消息
  const input = [
    { role: 'system', content: LEETCODE_SYSTEM_PROMPT },
    ...conversationHistory,
    { role: 'user', content: question.trim() },
  ]

  console.log('\n🔗 [步骤3] 最终拼接的消息数组:')
  console.log('  总消息数量:', input.length)
  input.forEach((msg, index) => {
    const preview = msg.content.substring(0, 100).replace(/\n/g, '\\n')
    console.log(`  [${index}] ${msg.role}: ${preview}${msg.content.length > 100 ? '...' : ''}`)
  })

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

  console.log('\n📤 [步骤5] 正在发送请求...')
  const startTime = Date.now()

  const response = await fetch(endpoint, {
    method: 'POST',
    signal: signal,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  })

  const endTime = Date.now()
  console.log(`📥 收到响应 (耗时: ${endTime - startTime}ms)`)
  console.log('  状态码:', response.status)
  console.log('  状态文本:', response.statusText)

  if (!response.ok) {
    console.log('❌ 请求失败，解析错误信息...')
    const errorText = await response.text()
    console.log('  错误响应体:', errorText)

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

  console.log('✅ 请求成功，解析响应数据...')
  const responseData = await response.json()
  console.log('  响应数据大小:', JSON.stringify(responseData).length, '字符')

  return responseData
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

  console.log(
    `\n⏱️ 设置超时时间: ${timeoutMs / 1000}秒 (${currentReasoningEffort} reasoning effort)`,
  )

  // 在发送请求前，构造并打印完整的请求体
  const requestBody = {
    model: config.model || MODEL,
    input: payload.input,
    reasoning: {
      effort: currentReasoningEffort,
    },
  }

  console.log('\n📋 [步骤4] 即将发送的完整请求体:')
  console.log(
    '  API 地址:',
    `${config.customOpenAiApiUrl || 'https://api.openai.com'}/v1/responses`,
  )
  console.log('  请求方法: POST')
  console.log('  请求头:')
  console.log('    Content-Type: application/json')
  console.log('    Authorization: Bearer', apiKey)
  console.log('\n  完整请求体 JSON:')
  console.log(JSON.stringify(requestBody, null, 2))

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

// ===== 命令行接口 =====
async function main() {
  // 获取命令行参数
  const args = process.argv.slice(2)

  if (args.length === 0) {
    console.log('使用方法:')
    console.log('  node test-gpt5-api.mjs "你的问题"')
    console.log('')
    console.log('环境变量配置:')
    console.log('  OPENAI_API_KEY=your_api_key          # 必需：OpenAI API Key')
    console.log('  CUSTOM_OPENAI_API_URL=https://...    # 可选：自定义API URL')
    console.log('  MODEL=gpt-5                          # 可选：模型名称')
    console.log('  REASONING_EFFORT=2                   # 可选：推理级别 (0-3)')
    console.log('  MAX_CONVERSATION_CONTEXT_LENGTH=9    # 可选：对话上下文长度')
    console.log('')
    console.log('示例:')
    console.log('  OPENAI_API_KEY=sk-xxx node test-gpt5-api.mjs "解释快速排序算法"')
    process.exit(1)
  }

  const question = args.join(' ')

  console.log('='.repeat(60))
  console.log('GPT-5 API 测试脚本')
  console.log('='.repeat(60))
  console.log(`问题: ${question}`)
  console.log('='.repeat(60))

  try {
    const answer = await askGpt5(question)
    console.log('\n回答:')
    console.log('-'.repeat(60))
    console.log(answer)
    console.log('-'.repeat(60))
  } catch (error) {
    console.error('执行错误:', error.message)
    process.exit(1)
  }
}

// 如果直接运行此脚本，则执行main函数
// 使用更可靠的跨平台判断方式
import { fileURLToPath } from 'url'
import { resolve } from 'path'

const __filename = fileURLToPath(import.meta.url)
const scriptPath = resolve(process.argv[1])
const currentPath = resolve(__filename)

if (currentPath === scriptPath) {
  main().catch(console.error)
}
