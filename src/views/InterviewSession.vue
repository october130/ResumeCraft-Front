<template>
  <div class="interview-session" v-loading="loading">
    <div class="session-top">
      <el-button text class="back-btn" @click="goBackToList">
        <el-icon><ArrowLeft /></el-icon>
        <span>返回列表</span>
      </el-button>
    </div>

    <!-- 进度 -->
    <div class="progress-block" v-if="totalQuestions > 0 && currentQuestion">
      <div class="progress-meta">
        <span class="progress-title">第 {{ Math.min(currentIndex + 1, totalQuestions) }} 题 / 共 {{ totalQuestions }} 题</span>
        <span class="progress-done">已完成 {{ Math.min(currentIndex, totalQuestions) }} / {{ totalQuestions }}</span>
      </div>
      <div
        class="progress-steps"
        role="progressbar"
        aria-label="答题进度"
        aria-valuemin="1"
        :aria-valuemax="totalQuestions"
        :aria-valuenow="Math.min(currentIndex + 1, totalQuestions)"
      >
        <span
          v-for="i in totalQuestions"
          :key="i"
          class="progress-step"
          :class="{ 'is-done': i - 1 < currentIndex, 'is-current': i - 1 === currentIndex }"
        ></span>
      </div>
    </div>

    <!-- 题目 -->
    <div class="panel question-card" v-if="currentQuestion">
      <div class="question-meta" v-if="currentQuestion.category || difficultyLabel">
        <span class="tag" v-if="currentQuestion.category">{{ currentQuestion.category }}</span>
        <span class="tag tag-quiet" v-if="difficultyLabel">{{ difficultyLabel }}</span>
      </div>

      <div class="question-body">
        <template v-for="(block, bi) in questionBlocks" :key="bi">
          <ul v-if="block.type === 'ul'" class="q-list">
            <li v-for="(item, ii) in block.items" :key="ii">
              <InlineSegments :segments="item" />
            </li>
          </ul>
          <ol v-else-if="block.type === 'ol'" class="q-list q-list-ordered">
            <li v-for="(item, ii) in block.items" :key="ii">
              <InlineSegments :segments="item" />
            </li>
          </ol>
          <pre v-else-if="block.type === 'code'" class="q-code"><code>{{ block.text }}</code></pre>
          <p v-else class="q-para"><InlineSegments :segments="block.inlines" /></p>
        </template>
      </div>

      <div class="answer-section">
        <div class="answer-head">
          <label class="answer-label" for="interview-answer">你的回答</label>
          <span class="answer-count">{{ answer.length }} 字</span>
        </div>
        <el-input
          id="interview-answer"
          v-model="answer"
          class="answer-input"
          type="textarea"
          :rows="7"
          resize="vertical"
          placeholder="在这里输入你的回答"
          :disabled="submitting"
          aria-label="回答输入框"
          @keydown="handleKeydown"
        />
      </div>

      <div class="action-bar">
        <el-button
          class="exit-btn"
          :disabled="submitting"
          @click="handleExit"
        >
          <el-icon><SwitchButton /></el-icon>
          <span>退出答题</span>
        </el-button>
        <span class="action-hint">{{ submitting ? '正在提交，请稍候' : 'Ctrl + Enter 快捷提交' }}</span>
        <el-button
          class="submit-btn"
          :disabled="!answer.trim() || submitting"
          type="primary"
          size="large"
          @click="handleSubmit"
        >
          <template v-if="submitting">提交中...</template>
          <template v-else>{{ isLast ? '提交并完成' : '提交下一题' }}</template>
        </el-button>
      </div>
    </div>

    <!-- 已完成 -->
    <div class="panel done-card" v-else-if="isCompleted">
      <el-icon :size="30" class="done-icon"><CircleCheck /></el-icon>
      <h3>面试已完成</h3>
      <p>所有题目已提交，评估报告生成后即可查看。</p>
      <el-button type="primary" class="done-btn" @click="$router.push(`/interview/report/${sessionId}`)">查看报告</el-button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, h, Fragment, defineComponent } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { submitAnswer } from '../api/interview'

/* ---------- 安全的题目文本渲染：仅解析为 VNode 文本/代码/加粗节点，不使用 v-html ---------- */

function parseInline(text) {
  const segments = []
  let buffer = ''
  let i = 0

  const flush = () => {
    if (buffer) {
      segments.push({ type: 'text', text: buffer })
      buffer = ''
    }
  }

  while (i < text.length) {
    const ch = text[i]
    if (ch === '`') {
      const end = text.indexOf('`', i + 1)
      if (end > i + 1) {
        flush()
        segments.push({ type: 'code', text: text.slice(i + 1, end) })
        i = end + 1
        continue
      }
    }
    if (ch === '*' && text[i + 1] === '*') {
      const end = text.indexOf('**', i + 2)
      if (end > i + 2) {
        flush()
        segments.push({ type: 'bold', children: parseInline(text.slice(i + 2, end)) })
        i = end + 2
        continue
      }
    }
    buffer += ch
    i++
  }
  flush()
  return segments
}

function parseBlocks(raw) {
  const source = String(raw ?? '').replace(/\r\n?/g, '\n')
  const lines = source.split('\n')
  const blocks = []
  let para = []
  let list = null
  let codeLines = null

  const flushPara = () => {
    if (!para.length) return
    blocks.push({ type: 'p', inlines: parseInline(para.join('\n')) })
    para = []
  }
  const flushList = () => {
    if (!list) return
    blocks.push({ type: list.ordered ? 'ol' : 'ul', items: list.items })
    list = null
  }
  const flushAll = () => {
    flushPara()
    flushList()
  }

  for (const line of lines) {
    if (codeLines !== null) {
      if (/^\s*```/.test(line)) {
        blocks.push({ type: 'code', text: codeLines.join('\n') })
        codeLines = null
      } else {
        codeLines.push(line)
      }
      continue
    }
    if (/^\s*```/.test(line)) {
      flushAll()
      codeLines = []
      continue
    }
    if (!line.trim()) {
      flushAll()
      continue
    }
    const ul = line.match(/^\s*[-*•]\s+(.*)$/)
    const ol = line.match(/^\s*\d+[.)、]\s+(.*)$/)
    if (ul || ol) {
      flushPara()
      const ordered = !!ol
      if (!list || list.ordered !== ordered) {
        flushList()
        list = { ordered, items: [] }
      }
      list.items.push(parseInline((ul ? ul[1] : ol[1]).trim()))
      continue
    }
    flushList()
    para.push(line)
  }
  if (codeLines !== null) blocks.push({ type: 'code', text: codeLines.join('\n') })
  flushAll()
  if (!blocks.length) blocks.push({ type: 'p', inlines: [] })
  return blocks
}

const InlineSegments = defineComponent({
  name: 'InlineSegments',
  props: {
    segments: { type: Array, required: true }
  },
  setup(props) {
    const renderSegments = (segments) =>
      segments.map((seg, index) => {
        if (seg.type === 'code') {
          return h('code', { key: index, class: 'q-inline-code' }, seg.text)
        }
        if (seg.type === 'bold') {
          return h('strong', { key: index, class: 'q-inline-strong' }, renderSegments(seg.children))
        }
        return seg.text
      })
    return () => h(Fragment, renderSegments(props.segments))
  }
})

const route = useRoute()
const router = useRouter()

const sessionId = route.params.sessionId
const loading = ref(false)
const questions = ref([])
const currentIndex = ref(0)
const totalQuestions = ref(0)
const answer = ref('')
const submitting = ref(false)
const sessionDifficulty = ref('')

const currentQuestion = computed(() => questions.value[currentIndex.value])
const isLast = computed(() => currentIndex.value >= totalQuestions.value - 1)
const isCompleted = computed(() => questions.value.length > 0 && currentIndex.value >= totalQuestions.value)
const questionBlocks = computed(() => parseBlocks(currentQuestion.value?.question || ''))
const difficultyLabel = computed(() => {
  const d = currentQuestion.value?.difficulty || sessionDifficulty.value
  return { junior: '初级', mid: '中级', senior: '高级' }[d] || ''
})

onMounted(() => {
  const saved = localStorage.getItem(`session_${sessionId}`)
  if (saved) {
    const data = JSON.parse(saved)
    questions.value = data.questions || []
    totalQuestions.value = data.totalQuestions || questions.value.length
    sessionDifficulty.value = data.difficulty || ''

    if (data.answers?.length) {
      currentIndex.value = data.answers.length
    }
  } else {
    ElMessage.error('面试数据不存在，请重新创建')
    goBackToList()
  }
})

function goBackToList() {
  router.push('/interview')
}

async function handleExit() {
  if (submitting.value) return
  try {
    await ElMessageBox.confirm(
      '已生成的题目和答题记录会保留，可在面试记录中继续查看。',
      '退出答题？',
      {
        type: 'warning',
        confirmButtonText: '退出答题',
        cancelButtonText: '继续答题'
      }
    )
  } catch (e) {
    return
  }
  goBackToList()
}

function handleKeydown(event) {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
    event.preventDefault()
    handleSubmit()
  }
}

async function handleSubmit() {
  if (!answer.value.trim() || submitting.value) return
  submitting.value = true
  try {
    const res = await submitAnswer(sessionId, {
      sessionId,
      questionIndex: currentIndex.value,
      answer: answer.value.trim()
    })
    if (res.code === 200) {
      answer.value = ''

      if (res.data.hasNextQuestion) {
        currentIndex.value++
        ElMessage.success('回答已提交')
      } else {
        currentIndex.value = totalQuestions.value
        localStorage.removeItem(`session_${sessionId}`)
        ElMessage.success('所有题目已答完，正在生成评估报告')
      }
    }
  } catch (e) {
    // 错误已在拦截器中处理
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.interview-session {
  max-width: 820px;
  margin: 0 auto;
  padding: 2px 0 32px;
}

/* 顶部返回 */
.session-top {
  display: flex;
  align-items: center;
  min-height: 30px;
}

.back-btn {
  color: var(--muted) !important;
  margin-left: -8px;
  padding: 5px 8px !important;
  font-size: 13px;
  gap: 4px;
}

.back-btn:hover {
  color: var(--ink) !important;
  background: var(--surface-2) !important;
}

.back-btn .el-icon {
  font-size: 14px;
}

/* 进度 */
.progress-block {
  margin: 18px 0 20px;
}

.progress-meta {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.progress-title {
  font-size: 15px;
  font-weight: 600;
  line-height: 1.4;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
}

.progress-done {
  font-size: 12px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.progress-steps {
  display: flex;
  align-items: center;
  gap: 6px;
}

.progress-step {
  flex: 1;
  height: 4px;
  border-radius: 2px;
  background: var(--line);
  transition: background-color 0.2s ease;
}

.progress-step.is-done {
  background: var(--accent);
}

.progress-step.is-current {
  height: 6px;
  background: var(--accent);
}

/* 题目面板 */
.question-card {
  padding: 28px 32px;
}

.question-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 18px;
}

.tag {
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 9px;
  font-size: 12px;
  line-height: 1;
  color: var(--ink-2);
  background: var(--surface-2);
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
}

.tag-quiet {
  color: var(--muted);
  background: transparent;
}

.question-body {
  margin-bottom: 24px;
}

.q-para {
  font-size: 17px;
  font-weight: 400;
  line-height: 1.8;
  color: var(--ink);
  white-space: pre-wrap;
  word-break: break-word;
  text-wrap: pretty;
}

.q-para + .q-para,
.q-para + .q-list,
.q-list + .q-para,
.q-list + .q-list,
.q-para + .q-code,
.q-code + .q-para {
  margin-top: 12px;
}

.q-list {
  padding-left: 20px;
  font-size: 15px;
  font-weight: 400;
  line-height: 1.8;
  color: var(--ink-2);
}

.q-list li + li {
  margin-top: 4px;
}

.q-list li::marker {
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.q-code {
  margin: 0;
  padding: 12px 14px;
  font-family: var(--font-mono);
  font-size: 13px;
  line-height: 1.7;
  color: var(--ink);
  background: var(--surface-2);
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  overflow-x: auto;
  white-space: pre;
}

:deep(.q-inline-code) {
  padding: 1px 5px;
  font-family: var(--font-mono);
  font-size: 0.9em;
  font-weight: 400;
  line-height: 1.5;
  color: var(--ink);
  background: var(--surface-2);
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  white-space: nowrap;
}

:deep(.q-inline-strong) {
  font-weight: 600;
  color: var(--ink);
}

/* 回答区 */
.answer-section {
  padding-top: 20px;
  border-top: 1px solid var(--line);
}

.answer-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.answer-label {
  font-size: 13px;
  font-weight: 600;
  line-height: 1.4;
  color: var(--ink);
}

.answer-count {
  font-size: 12px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.answer-input :deep(.el-textarea__inner) {
  min-height: 200px !important;
  padding: 14px 16px;
  font-size: 14px;
  line-height: 1.75;
  color: var(--ink);
  background: var(--surface);
  resize: vertical;
}

.answer-input :deep(.el-textarea__inner:focus) {
  box-shadow: 0 0 0 1px var(--accent) inset !important;
}

.answer-input :deep(.el-textarea__inner:disabled) {
  background: var(--surface-2);
  color: var(--muted);
}

/* 操作栏 */
.action-bar {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 16px;
  margin-top: 18px;
}

.action-hint {
  justify-self: center;
  font-size: 12px;
  color: var(--muted);
  text-align: center;
}

.exit-btn {
  justify-self: start;
  height: 36px;
  padding: 0 14px;
  font-size: 13px;
  color: var(--ink-2);
  background: transparent;
  border-color: var(--line);
  gap: 5px;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.exit-btn .el-icon {
  font-size: 14px;
}

.exit-btn:hover,
.exit-btn:focus-visible {
  color: var(--ink);
  background: var(--surface-2);
  border-color: var(--line);
}

.exit-btn.is-disabled {
  color: var(--muted);
  background: transparent;
  border-color: var(--line);
}

.submit-btn {
  justify-self: end;
  min-width: 128px;
  height: 40px;
  padding: 0 20px;
  font-size: 14px;
  transition: background-color 0.15s ease, border-color 0.15s ease, transform 0.12s ease;
}

.submit-btn.is-disabled {
  background: var(--surface-2) !important;
  border-color: var(--line) !important;
  color: var(--muted) !important;
  cursor: not-allowed;
}

.submit-btn:not(.is-disabled):hover {
  background: var(--accent-ink) !important;
  border-color: var(--accent-ink) !important;
}

.submit-btn:not(.is-disabled):active {
  transform: scale(0.98);
}

/* 完成态 */
.done-card {
  text-align: center;
  padding: 56px 32px;
}

.done-icon {
  color: var(--accent);
}

.done-card h3 {
  margin: 14px 0 8px;
  font-size: 18px;
  font-weight: 600;
  color: var(--ink);
}

.done-card p {
  margin: 0 0 24px;
  font-size: 13px;
  color: var(--muted);
}

.done-btn {
  min-width: 120px;
  height: 40px;
}

@media (max-width: 900px) {
  .question-card {
    padding: 22px 20px;
  }

  .q-para {
    font-size: 16px;
  }
}

@media (max-width: 640px) {
  .action-bar {
    grid-template-columns: 1fr;
    align-items: stretch;
    gap: 10px;
  }

  .action-hint {
    order: 1;
    justify-self: center;
  }

  .exit-btn {
    order: 2;
    justify-self: stretch;
    width: 100%;
  }

  .submit-btn {
    order: 3;
    justify-self: stretch;
    width: 100%;
  }
}
</style>
