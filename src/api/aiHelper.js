import request from './request'

// AI 面试助手对话
export function chatWithAiHelper(message) {
  return request.post('/ai-helper/chat', { message }, { timeout: 120000 })
}
