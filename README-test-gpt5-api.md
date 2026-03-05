# GPT-5 API 测试脚本使用说明

这个测试脚本 `test-gpt5-api.mjs` 允许您在终端中直接测试 `src/services/apis/gpt5-api.mjs` 的核心功能，无需浏览器环境。

## 功能特性

- ✅ 完全独立运行，无需浏览器扩展环境
- ✅ 支持所有 GPT-5 API 的核心功能
- ✅ 支持不同的 reasoning effort 级别
- ✅ 详细的错误诊断和中文提示
- ✅ 灵活的环境变量配置
- ✅ 命令行友好的接口

## 安装依赖

确保您的项目已安装必要的依赖：

```bash
npm install
```

主要依赖：
- `lodash-es` - 用于 `isEmpty` 函数
- Node.js 内置的 `fetch` API（Node.js 18+）

## 环境变量配置

### 必需配置

```bash
export OPENAI_API_KEY="sk-your-api-key-here"
```

### 可选配置

```bash
# 自定义 API URL（默认：https://api.openai.com）
export CUSTOM_OPENAI_API_URL="https://your-custom-api.com"

# 模型名称（默认：gpt-5）
export MODEL="gpt-5"

# 推理级别（默认：2）
# 0: minimal - 最快响应
# 1: low - 较快响应  
# 2: medium - 平衡模式
# 3: high - 深度思考（可能需要20分钟）
export REASONING_EFFORT=2

# 对话上下文长度（默认：9）
export MAX_CONVERSATION_CONTEXT_LENGTH=9
```

## 使用方法

### 基本用法

```bash
# 设置 API Key 并运行
OPENAI_API_KEY=sk-xxx node test-gpt5-api.mjs "你的问题"
```

### 完整示例

```bash
# 基本问题
OPENAI_API_KEY=sk-xxx node test-gpt5-api.mjs "解释快速排序算法"

# 使用高推理级别
OPENAI_API_KEY=sk-xxx REASONING_EFFORT=3 node test-gpt5-api.mjs "设计一个复杂的分布式系统架构"

# 使用自定义模型
OPENAI_API_KEY=sk-xxx MODEL=gpt-5-mini node test-gpt5-api.mjs "简单的编程问题"

# LeetCode 问题（脚本内置了 LeetCode 专家提示）
OPENAI_API_KEY=sk-xxx node test-gpt5-api.mjs "给定一个整数数组 nums 和一个目标值 target，请你在该数组中找出和为目标值的那两个整数，并返回它们的数组下标。"
```

### Windows 用户

```cmd
set OPENAI_API_KEY=sk-xxx
node test-gpt5-api.mjs "你的问题"
```

或者使用 PowerShell：

```powershell
$env:OPENAI_API_KEY="sk-xxx"
node test-gpt5-api.mjs "你的问题"
```

## 输出示例

```
============================================================
GPT-5 API 测试脚本
============================================================
问题: 解释快速排序算法
============================================================
GPT-5 API 请求 - Reasoning Effort: medium
请求体: {
  "model": "gpt-5",
  "input": [
    {
      "role": "system",
      "content": "You are a senior Algorithms Interviewer..."
    },
    {
      "role": "user", 
      "content": "解释快速排序算法"
    }
  ],
  "reasoning": {
    "effort": "medium"
  }
}
设置超时时间: 600秒 (medium reasoning effort)

回答:
------------------------------------------------------------
[GPT-5 的详细回答会在这里显示]
------------------------------------------------------------
```

## 错误处理

脚本包含详细的错误诊断功能：

### 常见错误及解决方案

1. **API Key 未设置**
   ```
   【配置错误】OPENAI_API_KEY 未设置
   ```
   解决：设置正确的 `OPENAI_API_KEY` 环境变量

2. **API Key 无效**
   ```
   【请求失败，已为你分析可能原因】
   HTTP 状态码：401
   可能原因：
   · 可能未提供或提供了错误的 API Key；请检查 OPENAI_API_KEY 是否正确。
   ```

3. **配额不足**
   ```
   HTTP 状态码：403
   可能原因：
   · 账号权限不足或配额用尽；请检查账户额度与该模型的使用权限。
   ```

4. **请求超时**
   ```
   【请求超时】操作超过 600 秒后被中断。
   当前使用 medium reasoning effort 模式。
   ```

## 推理级别说明

| 级别 | 名称 | 超时时间 | 适用场景 |
|------|------|----------|----------|
| 0 | minimal | 5分钟 | 简单问题，快速回答 |
| 1 | low | 7.5分钟 | 一般问题 |
| 2 | medium | 10分钟 | 复杂问题（默认） |
| 3 | high | 20分钟 | 需要深度思考的复杂问题 |

## 高级用法

### 作为模块导入

您也可以在其他 Node.js 脚本中导入使用：

```javascript
import { askGpt5 } from './test-gpt5-api.mjs'

// 设置环境变量
process.env.OPENAI_API_KEY = 'sk-xxx'

// 调用函数
const answer = await askGpt5('你的问题')
console.log(answer)

// 带对话历史
const session = {
  conversationRecords: [
    { question: '什么是递归？', answer: '递归是函数调用自身的编程技术...' }
  ]
}
const answer2 = await askGpt5('递归有什么缺点？', session)
```

### 批量测试

创建一个批量测试脚本：

```javascript
import { askGpt5 } from './test-gpt5-api.mjs'

const questions = [
  '解释冒泡排序',
  '什么是二分查找？',
  '动态规划的基本思想'
]

for (const question of questions) {
  console.log(`\n问题: ${question}`)
  const answer = await askGpt5(question)
  console.log(`回答: ${answer}`)
  console.log('-'.repeat(80))
}
```

## 故障排除

1. **模块导入错误**
   - 确保使用 Node.js 18+ 版本
   - 确保项目中有 `lodash-es` 依赖

2. **网络连接问题**
   - 检查网络连接
   - 如果在中国大陆，可能需要配置代理

3. **API 限制**
   - 检查 OpenAI 账户的使用限制
   - 确认有 GPT-5 的访问权限

## 注意事项

- GPT-5 API 目前可能还在测试阶段，确保您的账户有相应权限
- `high` 推理级别可能需要很长时间，请耐心等待
- 脚本内置了 LeetCode 专家提示，特别适合算法问题测试
- 所有输出都是中文，符合原始代码的设计

## 与原始文件的差异

这个测试脚本与原始的 `gpt5-api.mjs` 的主要差异：

1. **移除了浏览器依赖**：不再依赖 `webextension-polyfill`
2. **简化了配置**：使用环境变量替代浏览器存储
3. **添加了命令行接口**：可以直接从终端运行
4. **保留了核心逻辑**：所有 API 调用逻辑完全一致

这样您就可以在开发和测试过程中，无需启动整个浏览器扩展就能验证 GPT-5 API 的功能。
