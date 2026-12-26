import { defineStore } from 'pinia'
import { ref } from 'vue'

// 会话内存中的对话记录（不落 localStorage，刷新或重新登录即清空）
let seq = 0

export const useAiHelperStore = defineStore('aiHelper', () => {
  const messages = ref([])

  function addMessage(role, content, extra = {}) {
    const msg = { id: ++seq, role, content, ...extra }
    messages.value.push(msg)
    return msg
  }

  function removeMessage(id) {
    messages.value = messages.value.filter(m => m.id !== id)
  }

  function clearMessages() {
    messages.value = []
  }

  return { messages, addMessage, removeMessage, clearMessages }
})
