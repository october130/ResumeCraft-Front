<template>
  <div class="ai-helper">
    <div class="page-head">
      <div>
        <h2>AI面试助手</h2>
        <p class="page-sub">围绕面试准备随时提问，回答仅保留在当前会话中。</p>
      </div>
      <el-button
        v-if="store.messages.length"
        :disabled="sending"
        @click="handleClear"
      >
        <el-icon><Delete /></el-icon>
        清空对话
      </el-button>
    </div>

    <div class="panel chat-panel">
      <!-- 消息列表 -->
      <div ref="listRef" class="message-list">
        <div v-if="store.messages.length === 0" class="empty-state">
          <div class="empty-icon">
            <el-icon :size="24"><ChatLineRound /></el-icon>
          </div>
          <h3>有什么面试问题想聊聊？</h3>
          <p>可以询问简历优化、项目表达、常见面试题思路或面试复盘建议。</p>
          <div class="suggestions">
            <button
              v-for="item in suggestions"
              :key="item"
              type="button"
              class="suggestion"
              :disabled="sending"
              @click="handleSuggestion(item)"
            >
              {{ item }}
            </button>
          </div>
        </div>

        <template v-else>
          <div
            v-for="msg in store.messages"
            :key="msg.id"
            class="message-row"
            :class="`is-${msg.role}`"
          >
            <div class="msg-avatar">{{ msg.role === 'user' ? '我' : 'AI' }}</div>
            <div class="msg-body">
              <div v-for="(line, idx) in msg.content.split('\n')" :key="idx" class="msg-line">
                {{ line || ' ' }}
              </div>
              <div v-if="msg.role === 'error'" class="msg-error-actions">
                <el-button
                  v-if="msg.retryText"
                  link
                  type="primary"
                  :disabled="sending"
                  @click="handleRetry(msg)"
                >
                  重试
                </el-button>
              </div>
            </div>
          </div>

          <!-- 回答生成中 -->
          <div v-if="sending" class="message-row is-assistant">
            <div class="msg-avatar">AI</div>
            <div class="msg-body msg-loading">
              <el-icon class="is-loading"><Loading /></el-icon>
              <span>正在思考…</span>
            </div>
          </div>
        </template>
      </div>

      <!-- 输入区 -->
      <div class="composer">
        <el-input
          v-model="inputText"
          type="textarea"
          :autosize="{ minRows: 2, maxRows: 6 }"
          resize="none"
          maxlength="2000"
          show-word-limit
          :disabled="sending"
          placeholder="输入你的问题，Enter 发送，Shift + Enter 换行"
          @keydown="handleKeydown"
        />
        <div class="composer-foot">
          <span class="composer-hint">
            <template v-if="sending">回答生成中，请稍候</template>
            <template v-else>Enter 发送 · Shift + Enter 换行</template>
          </span>
          <el-button
            type="primary"
            :loading="sending"
            :disabled="sending || !inputText.trim()"
            @click="handleSend"
          >
            <el-icon v-if="!sending"><Promotion /></el-icon>
            发送
          </el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { chatWithAiHelper } from '../api/aiHelper'
import { useAiHelperStore } from '../store/aiHelper'

const MAX_LENGTH = 2000
const suggestions = [
  '如何用 STAR 法则介绍项目经历？',
  '面试被问到不熟悉的技术该怎么回答？',
  '帮我梳理一份前端岗位面试准备清单'
]

const store = useAiHelperStore()
const inputText = ref('')
const sending = ref(false)
const listRef = ref(null)

async function scrollToBottom() {
  await nextTick()
  const el = listRef.value
  if (el) el.scrollTop = el.scrollHeight
}

function validateQuestion(text) {
  if (!text) {
    ElMessage.warning('请输入问题内容')
    return false
  }
  if (text.length > MAX_LENGTH) {
    ElMessage.warning(`问题不能超过 ${MAX_LENGTH} 字`)
    return false
  }
  return true
}

async function requestAnswer(question) {
  if (sending.value) return
  sending.value = true
  await scrollToBottom()
  try {
    const res = await chatWithAiHelper(question)
    const answer = res?.data?.answer
    if (res?.code === 200 && answer) {
      store.addMessage('assistant', String(answer))
    } else {
      store.addMessage('error', res?.message || '未获取到回答，请稍后重试', { retryText: question })
    }
  } catch (err) {
    const message =
      err?.response?.data?.message ||
      err?.message ||
      '请求失败，请稍后重试'
    store.addMessage('error', message, { retryText: question })
  } finally {
    sending.value = false
    scrollToBottom()
  }
}

function handleSend() {
  if (sending.value) return
  const content = inputText.value.trim()
  if (!validateQuestion(content)) return
  store.addMessage('user', content)
  inputText.value = ''
  requestAnswer(content)
}

function handleSuggestion(text) {
  if (sending.value) return
  if (!validateQuestion(text)) return
  store.addMessage('user', text)
  requestAnswer(text)
}

function handleRetry(msg) {
  if (sending.value) return
  store.removeMessage(msg.id)
  requestAnswer(msg.retryText)
}

function handleKeydown(event) {
  if (event.key !== 'Enter') return
  if (event.shiftKey) return
  // 输入法组合中按 Enter 用于选词，不发送
  if (event.isComposing || event.keyCode === 229) return
  event.preventDefault()
  handleSend()
}

async function handleClear() {
  if (sending.value) return
  try {
    await ElMessageBox.confirm('确定清空当前对话记录吗？', '提示')
    store.clearMessages()
  } catch {
    // 取消清空
  }
}
</script>

<style scoped>
.ai-helper {
  max-width: 1000px;
  margin: 0 auto;
  height: calc(100vh - 112px);
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.chat-panel {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 0;
  overflow: hidden;
}

.message-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 24px;
}

.empty-state {
  height: 100%;
  min-height: 280px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 24px 0;
}

.empty-icon {
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: var(--accent-soft);
  border: 1px solid var(--accent-line);
  color: var(--accent);
  margin-bottom: 14px;
}

.empty-state h3 {
  margin: 0 0 6px;
  font-size: 15px;
  font-weight: 600;
  color: var(--ink);
}

.empty-state p {
  margin: 0;
  font-size: 13px;
  color: var(--muted);
}

.suggestions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  margin-top: 20px;
  max-width: 640px;
}

.suggestion {
  padding: 7px 12px;
  font-size: 12px;
  color: var(--ink-2);
  background: var(--surface-2);
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  cursor: pointer;
  font-family: inherit;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.suggestion:hover:not(:disabled) {
  background: var(--accent-soft);
  border-color: var(--accent-line);
  color: var(--accent-ink);
}

.suggestion:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.message-row {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 18px;
}

.message-row:last-child {
  margin-bottom: 0;
}

.message-row.is-user {
  flex-direction: row-reverse;
}

.msg-avatar {
  width: 30px;
  height: 30px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  font-size: 12px;
  font-weight: 600;
  background: var(--surface-2);
  border: 1px solid var(--line-strong);
  color: var(--ink-2);
}

.message-row.is-user .msg-avatar {
  background: var(--accent-soft);
  border-color: var(--accent-line);
  color: var(--accent-ink);
}

.msg-body {
  max-width: 76%;
  padding: 10px 14px;
  border-radius: var(--radius);
  font-size: 13px;
  line-height: 1.7;
  white-space: pre-wrap;
  word-break: break-word;
  background: var(--surface-2);
  border: 1px solid var(--line);
  color: var(--ink-2);
}

.message-row.is-user .msg-body {
  background: var(--accent-soft);
  border-color: var(--accent-line);
  color: var(--ink);
}

.message-row.is-error .msg-body,
.msg-body.msg-error {
  background: var(--danger-soft);
  border-color: var(--danger-line);
  color: var(--danger);
}

.msg-line {
  min-height: 1em;
}

.msg-error-actions {
  margin-top: 4px;
}

.msg-loading {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--muted);
}

.composer {
  flex-shrink: 0;
  padding: 14px 20px 16px;
  border-top: 1px solid var(--line);
  background: var(--surface);
}

.composer-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 10px;
}

.composer-hint {
  font-size: 12px;
  color: var(--muted);
}

.composer .el-button {
  min-width: 88px;
}

@media (max-width: 768px) {
  .ai-helper {
    height: auto;
    min-height: calc(100vh - 112px);
  }
  .chat-panel {
    min-height: 520px;
  }
  .msg-body {
    max-width: 84%;
  }
}
</style>
