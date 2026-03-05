# GPT-5 Reasoning Effort 问题修复说明

## 问题描述
当将 reasoning effort 设置为 "high" 时，GPT-5 API 调用会长时间没有响应，而 medium 模式下可以正常使用。

## 问题分析

### 1. 超时设置问题
- **原问题**: 所有 reasoning effort 级别都使用相同的超时时间（5分钟）
- **影响**: high reasoning effort 需要更长的思考时间，5分钟超时过短
- **原因**: 根据官方文档，high reasoning effort 需要更长时间进行深度思考

### 2. 错误处理不够详细
- **原问题**: 超时错误信息不够详细，用户无法了解具体原因
- **影响**: 用户不知道如何调整参数或等待时间

## 修复方案

### 1. 动态超时设置
为不同的 reasoning effort 级别设置不同的超时时间：

```javascript
const REASONING_EFFORT_TIMEOUTS = {
  minimal: BASE_TIMEOUT_MS,      // 5分钟
  low: BASE_TIMEOUT_MS * 1.5,   // 7.5分钟  
  medium: BASE_TIMEOUT_MS * 2,   // 10分钟
  high: BASE_TIMEOUT_MS * 4      // 20分钟
}
```

### 2. 增强的错误处理
- 添加详细的超时说明
- 提供针对性的建议
- 显示当前使用的 reasoning effort 级别

### 3. 改进的日志记录
- 记录每次请求的 reasoning effort 级别
- 显示设置的超时时间
- 便于调试和问题排查

## 使用方法

### 1. 滑块设置
- **Minimal (0)**: 快速响应，适合简单问题
- **Low (1)**: 较快响应，平衡速度和质量
- **Medium (2)**: 平衡响应时间和思考深度
- **High (3)**: 深度思考，需要等待更长时间

### 2. 等待时间建议
- **Minimal/Low**: 通常 1-3 分钟内响应
- **Medium**: 通常 3-10 分钟内响应  
- **High**: 可能需要 10-20 分钟，请耐心等待

### 3. 使用建议
- **简单问题**: 使用 minimal 或 low
- **一般问题**: 使用 medium
- **复杂问题**: 使用 high，但需要等待更长时间

## 测试方法

### 1. 使用测试脚本
运行 `test-gpt5-reasoning.js` 脚本测试不同 reasoning effort 级别：

```javascript
// 在浏览器控制台中运行
// 确保已设置正确的 API key
testGpt5ReasoningEffort()
```

### 2. 检查控制台日志
- 查看设置的超时时间
- 监控请求状态
- 检查错误信息

## 注意事项

### 1. API 配额
- High reasoning effort 消耗更多 API 配额
- 建议根据问题复杂度选择合适的级别

### 2. 网络稳定性
- 长时间请求需要稳定的网络连接
- 建议在网络良好时使用 high 模式

### 3. 问题复杂度
- 简单问题使用 high 模式是浪费
- 复杂问题使用 low 模式可能质量不够

## 故障排除

### 1. 如果仍然超时
1. 检查网络连接
2. 确认 API 配额充足
3. 尝试降低 reasoning effort 级别
4. 稍后重试

### 2. 如果 API 返回错误
1. 检查 API key 是否正确
2. 确认模型权限
3. 查看错误响应详情
4. 参考官方文档

## 相关链接
- [GPT-5 API 官方文档](https://cookbook.openai.com/examples/gpt-5/gpt-5_new_params_and_tools)
- [OpenAI API 参考](https://platform.openai.com/docs/api-reference)
