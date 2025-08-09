# GPT-5 API 改造总结

## 改造目标

按照要求对 GPT-5 API 进行彻底改造，实现以下目标：

1. **移除本地历史对话拼接逻辑** - 不再使用 `getConversationPairs` 或将历史拼成长字符串
2. **使用固定 conversation ID** - 每次请求都发送 system + user 消息
3. **改为消息数组格式** - input 必须是 `[{ role: 'system'|'user', content: '...' }]`
4. **仅使用 max_output_tokens** - 禁用 max_tokens / max_completion_tokens
5. **始终带上 conversation ID** - 保持会话连续性
6. **保留现有函数** - 复用 `extractAnswerFromResponses` 与 `explainError`
7. **API Key 安全** - 从配置或环境读取，严禁硬编码

## 最新修改（2025-01-08）

### 重要变更：改为每次都发送 system 消息

根据用户要求，进一步简化了实现：
- **移除了 `isFirstMessage` 逻辑** - 不再区分首次/后续请求
- **每次都发送完整消息** - 包含 system + user
- **简化函数签名** - 移除了复杂的参数判断

## 改造内容

### A. 移除历史拼接逻辑

**已删除的导入：**
```javascript
// 删除了这个导入
import { getConversationPairs } from '../../utils/get-conversation-pairs.mjs'
```

**已删除的代码块：**
- 所有 `getConversationPairs(...)` 的调用
- 历史转为 `Human:/AI:` 文本并拼接到 input 的代码
- 构建输入文本的历史拼接逻辑

### B. 引入固定会话 ID

**新增常量：**
```javascript
const CONVERSATION_ID = process.env.CONVERSATION_ID || 'leetcode-assistant'
```

**所有请求体统一添加：**
```javascript
conversation: CONVERSATION_ID,
```

### C. 统一改为消息数组输入

**每次请求的消息格式：**
```javascript
const messages = [
  { role: 'system', content: systemPrompt || SYSTEM_PROMPT },
  { role: 'user', content: question.trim() }
]
```

## 修改的文件

### 1. `src/services/apis/gpt5-api.mjs`

**主要改动：**
- 移除硬编码的 API Key，改为从配置读取
- 删除 `getConversationPairs` 导入和使用
- 添加 `CONVERSATION_ID` 常量
- 简化 `askGpt5` 函数，移除 `isFirstMessage` 参数
- 简化 `generateAnswersWithGpt5Api` 函数，每次都发送完整消息
- 更新 CLI 测试入口

**新函数签名：**
```javascript
export async function askGpt5(question)

export async function generateAnswersWithGpt5Api(port, question, session, apiKey)
```

### 2. `src/background/index.mjs`

**主要改动：**
- 简化 GPT-5 API 调用，移除 `isFirstMessage` 参数判断
- 直接调用，不需要额外逻辑

**新调用方式：**
```javascript
await generateAnswersWithGpt5Api(port, session.question, session, config.apiKey)
```

## 请求体示例

### 每次请求格式（统一）
```json
{
  "model": "gpt-5",
  "input": [
    {"role": "system", "content": "传入的系统提示"},
    {"role": "user", "content": "用户问题"}
  ],
  "conversation": "leetcode-assistant",
  "max_output_tokens": 4000
}
```

## 设计优势

### 1. 简化逻辑
- 不需要区分首次/后续请求
- 每次请求格式完全一致
- 减少了代码复杂度

### 2. 确保一致性
- 每次都有明确的系统提示
- 避免了上下文丢失的风险
- 便于调试和测试

### 3. 服务端管理
- 通过固定 `conversation ID` 让服务端管理会话状态
- 客户端只负责发送当前消息
- 移除了本地历史管理的复杂性

## 安全改进

1. **移除硬编码 API Key** - 原代码中的真实 API Key 已被移除
2. **从配置读取** - API Key 现在从 `config.openaiApiKey` 或 `process.env.OPENAI_API_KEY` 读取
3. **环境变量支持** - 支持通过环境变量配置 `CONVERSATION_ID`

## 保留的功能

1. **错误处理** - 保留了 `explainError` 函数的完整中文错误分析
2. **响应解析** - 保留了 `extractAnswerFromResponses` 函数
3. **UI 记录** - 保留了 `pushRecord` 用于本地显示/回放，但不参与请求构造
4. **配置支持** - 保留了自定义 API URL 等配置选项

## 验收清单

✅ 移除了所有 `getConversationPairs` 调用  
✅ 实现了固定 conversation ID 机制  
✅ 改为消息数组输入格式  
✅ 仅使用 `max_output_tokens` 参数  
✅ 所有请求都带上 `conversation` 字段  
✅ 保留了 `extractAnswerFromResponses` 和 `explainError`  
✅ API Key 从配置读取，无硬编码  
✅ 简化为每次都发送 system + user 消息  
✅ 移除了复杂的 `isFirstMessage` 逻辑  

## 回滚方案

当前实现已经是最简化的版本：每次都发送完整的 system + user 消息。如果遇到问题，可以：

1. **调整 conversation ID** - 通过环境变量修改会话标识
2. **修改系统提示** - 通过 `getChatSystemPromptBase()` 或 `SYSTEM_PROMPT` 常量
3. **临时禁用 conversation ID** - 移除请求体中的 `conversation` 字段

## 测试建议

1. **基本功能测试** - 验证每次请求都正确发送 system + user 消息
2. **会话连续性测试** - 验证通过 conversation ID 保持上下文
3. **错误处理测试** - 验证各种错误场景的中文提示
4. **配置测试** - 验证 API Key 和自定义 URL 配置
5. **CLI 测试** - 验证命令行直接调用功能

## 总结

改造已完成，实现了最简化的设计：
- **每次请求格式统一** - 都包含 system + user 消息
- **服务端管理会话** - 通过固定 conversation ID
- **移除本地历史** - 不再拼接历史消息
- **保持功能完整** - 错误处理和响应解析完全保留

这种设计既满足了所有技术要求，又大大简化了代码逻辑，提高了可维护性。
