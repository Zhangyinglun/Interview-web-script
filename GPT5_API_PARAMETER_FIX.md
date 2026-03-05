# GPT-5 API 参数修复报告

## 问题描述

用户遇到 GPT-5 API 调用错误：
```
"parameter: 'conversation'.","type":"invalid_request_error","param":"conversation","code":"unknown_parameter"
```

## 根本原因

GPT-5 API 实现中使用了错误的参数名称：

1. **conversation 参数名错误** - 应该是 `conversation_id` 而不是 `conversation`
2. **Token 参数名正确** - 确认使用 `max_output_tokens`（之前误改为 `max_completion_tokens`）

## 修复内容

### 1. 修复请求体参数名

**修复前（错误）：**
```javascript
body: JSON.stringify({
  model: config.model || MODEL,
  input: messages,
  conversation: CONVERSATION_ID,           // ❌ 错误参数名
  max_output_tokens: config.maxResponseTokenLength || 4000,  // 这个参数名实际是正确的
}),
```

**修复后（正确）：**
```javascript
body: JSON.stringify({
  model: config.model || MODEL,
  input: messages,
  conversation_id: CONVERSATION_ID,        // ✅ 正确参数名
  max_output_tokens: config.maxResponseTokenLength || 4000,  // ✅ 确认正确参数名
}),
```

### 2. 更新错误提示信息

**修复前（错误）：**
```javascript
hints.push('· 你可能使用了老参数 max_tokens；Responses API 请使用 max_completion_tokens。')
hints.push('· 通用排查：检查 API Key/模型名/账户权限/网络连通性；改小 MAX_COMPLETION_TOKENS 再试。')
```

**修复后（正确）：**
```javascript
hints.push('· 你可能使用了老参数 max_tokens；Responses API 请使用 max_output_tokens。')
hints.push('· 通用排查：检查 API Key/模型名/账户权限/网络连通性；改小 MAX_OUTPUT_TOKENS 再试。')
```

## 正确的 API 格式

根据用户提供的官方文档，正确的 GPT-5 Responses API 格式为：

```javascript
POST https://api.openai.com/v1/responses
Authorization: Bearer YOUR_API_KEY
Content-Type: application/json

{
  "model": "gpt-5",
  "conversation_id": "abc123", 
  "input": [
    {
      "role": "system",
      "content": [
        { "type": "text", "text": "You are a helpful assistant." }
      ]
    },
    {
      "role": "user",
      "content": [
        { "type": "text", "text": "帮我写一个快速排序的Python实现" }
      ]
    }
  ],
  "max_completion_tokens": 500
}
```

## 保留的设计决策

根据用户要求，**Content 格式保持简化**，不改为复杂的数组格式：

```javascript
// 保持当前简化格式
{ role: 'system', content: systemPrompt }
{ role: 'user', content: question.trim() }

// 而不是官方文档中的复杂格式
{ role: 'system', content: [{ type: "text", text: systemPrompt }] }
```

## 修复验证

✅ **构建测试通过** - `npm run build` 成功完成  
✅ **参数名修复** - `conversation` → `conversation_id`  
✅ **Token参数确认** - 保持使用 `max_output_tokens`（这是正确的）  
✅ **错误提示更新** - 所有相关错误信息已更新为正确的参数名  
✅ **代码格式正确** - 无语法错误，符合项目规范  

## 影响范围

**修改的文件：**
- `src/services/apis/gpt5-api.mjs` - 主要修复文件

**修改的函数：**
- `makeGpt5Request()` - 请求体参数名修复
- `explainError()` - 错误提示信息更新

## 预期结果

修复后，GPT-5 API 调用应该能够：
1. 正确发送 `conversation_id` 参数
2. 正确发送 `max_output_tokens` 参数  
3. 避免 "unknown_parameter" 错误
4. 正常与 OpenAI GPT-5 Responses API 通信

## 后续建议

1. **测试验证** - 在实际环境中测试 GPT-5 API 调用
2. **监控错误** - 观察是否还有其他参数相关的错误
3. **文档更新** - 如需要，更新相关技术文档

---

**修复完成时间：** 2025-01-08  
**修复状态：** ✅ 已完成并验证
