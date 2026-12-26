import request from './request'

// 管理端 - AI 模型配置（仅 ADMIN 可用，后端 @RequireRole("ADMIN")）

// ---------- Provider ----------
export function getAiProviders() {
  return request.get('/admin/ai/providers')
}

export function createAiProvider(data) {
  return request.post('/admin/ai/providers', data)
}

export function updateAiProvider(id, data) {
  return request.put(`/admin/ai/providers/${id}`, data)
}

export function deleteAiProvider(id) {
  return request.delete(`/admin/ai/providers/${id}`)
}

export function testAiProvider(id, data) {
  return request.post(`/admin/ai/providers/${id}/test`, data || {})
}

// ---------- Model ----------
export function getAiModels(providerId) {
  return request.get('/admin/ai/models', {
    params: providerId ? { providerId } : {}
  })
}

export function createAiModel(data) {
  return request.post('/admin/ai/models', data)
}

export function updateAiModel(id, data) {
  return request.put(`/admin/ai/models/${id}`, data)
}

export function deleteAiModel(id) {
  return request.delete(`/admin/ai/models/${id}`)
}

export function setDefaultAiModel(id) {
  return request.post(`/admin/ai/models/${id}/default`)
}

export function testAiModel(id) {
  return request.post(`/admin/ai/models/${id}/test`)
}
