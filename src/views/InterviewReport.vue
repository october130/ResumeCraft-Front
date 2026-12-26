<template>
  <div class="interview-report" v-loading="loading">
    <div class="page-head">
      <div class="head-left">
        <el-button text class="back-btn" @click="$router.push('/interview')">
          <el-icon><ArrowLeft /></el-icon> 返回
        </el-button>
        <h2>面试评估报告</h2>
      </div>
    </div>

    <!-- 基本信息 -->
    <div class="panel info-panel" v-if="detail.sessionId">
      <div class="meta-row">
        <div class="meta-item">
          <span class="meta-label">技能方向</span>
          <span class="meta-value">{{ skillLabel(detail.skillId) }}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">难度</span>
          <span class="meta-value">{{ diffText(detail.difficulty) }}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">题目数</span>
          <span class="meta-value">{{ detail.totalQuestions }}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">状态</span>
          <span class="meta-value" :class="statusClass(detail.status)">{{ statusText(detail.status) }}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">评估</span>
          <span class="meta-value" :class="evalClass(detail.evaluateStatus)">{{ evalText(detail.evaluateStatus) }}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">创建时间</span>
          <span class="meta-value">{{ formatTime(detail.createdAt) }}</span>
        </div>
      </div>
    </div>

    <!-- 总评分 -->
    <div class="panel score-panel" v-if="detail.overallScore != null">
      <h3 class="section-title">总体评分</h3>
      <div class="overall-score">
        <el-progress
          type="circle"
          :percentage="detail.overallScore"
          :width="132"
          :stroke-width="6"
          color="#1F3A5F"
        >
          <span class="big-score">{{ detail.overallScore }}</span>
        </el-progress>
        <p class="overall-feedback">{{ detail.overallFeedback }}</p>
      </div>
    </div>

    <!-- 优势 & 改进 -->
    <div class="two-col" v-if="detail.strengths?.length || detail.improvements?.length">
      <div class="panel">
        <h3 class="section-title">优势</h3>
        <ul v-if="detail.strengths?.length" class="plain-list">
          <li v-for="(s, i) in detail.strengths" :key="i">{{ s }}</li>
        </ul>
        <div v-else class="empty-text">暂无数据</div>
      </div>
      <div class="panel">
        <h3 class="section-title">改进建议</h3>
        <ul v-if="detail.improvements?.length" class="plain-list">
          <li v-for="(s, i) in detail.improvements" :key="i">{{ s }}</li>
        </ul>
        <div v-else class="empty-text">暂无数据</div>
      </div>
    </div>

    <!-- 各题详情 -->
    <div class="panel answers-panel" v-if="detail.answers?.length">
      <h3 class="section-title">答题详情</h3>
      <div v-for="(ans, i) in detail.answers" :key="i" class="answer-detail">
        <div class="answer-header">
          <span class="answer-q-title">第 {{ ans.questionIndex + 1 }} 题 · {{ ans.category }}</span>
          <span v-if="ans.score != null" class="answer-score" :class="scoreClass(ans.score)">{{ ans.score }} 分</span>
        </div>
        <div class="answer-q">{{ ans.question }}</div>

        <div class="answer-block">
          <div class="answer-label">你的回答</div>
          <div class="answer-text">{{ ans.userAnswer }}</div>
        </div>
        <div class="answer-block">
          <div class="answer-label">参考答案</div>
          <div class="answer-text">{{ ans.referenceAnswer }}</div>
        </div>
        <div class="answer-block">
          <div class="answer-label">反馈</div>
          <div class="answer-text">{{ ans.feedback }}</div>
        </div>
      </div>
    </div>

    <!-- 等待评估 -->
    <div class="panel waiting-panel" v-if="detail.status === 'COMPLETED' && detail.evaluateStatus !== 'COMPLETED' && detail.evaluateStatus !== 'FAILED'">
      <el-icon :size="22" class="waiting-icon"><Clock /></el-icon>
      <div>
        <h3>正在评估</h3>
        <p>面试已完成，报告生成后刷新本页查看。</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { getInterviewDetail } from '../api/interview'

const route = useRoute()
const loading = ref(false)
const detail = ref({})

onMounted(async () => {
  loading.value = true
  try {
    const res = await getInterviewDetail(route.params.sessionId)
    if (res.code === 200) {
      detail.value = res.data
    }
  } finally {
    loading.value = false
  }
})

function skillLabel(id) {
  return { 'java-backend': 'Java 后端', frontend: '前端开发', python: 'Python', go: 'Go 开发', algorithm: '数据结构与算法' }[id] || id || '综合'
}
function diffText(d) {
  return { junior: '初级', mid: '中级', senior: '高级' }[d] || d
}
function statusText(s) {
  return { CREATED: '待开始', IN_PROGRESS: '进行中', COMPLETED: '待评估', EVALUATED: '已完成' }[s] || s
}
function statusClass(s) {
  return s === 'IN_PROGRESS' ? 'is-active' : s === 'FAILED' ? 'is-error' : ''
}
function evalText(s) {
  return { PENDING: '待评估', RUNNING: '评估中', COMPLETED: '已完成', FAILED: '失败' }[s] || s
}
function evalClass(s) {
  return s === 'RUNNING' ? 'is-active' : s === 'FAILED' ? 'is-error' : ''
}
function scoreClass(s) {
  if (s >= 80) return 'score-high'
  if (s >= 60) return 'score-mid'
  return 'score-low'
}
function formatTime(t) {
  return t?.substring(0, 16).replace('T', ' ') || ''
}
</script>

<style scoped>
.interview-report {
  max-width: 1000px;
  margin: 0 auto;
}

.head-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.back-btn {
  color: var(--muted) !important;
  padding-left: 0 !important;
}

.info-panel {
  margin-bottom: 20px;
}

.meta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 16px 36px;
}

.meta-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.meta-label {
  font-size: 12px;
  color: var(--muted);
}

.meta-value {
  font-size: 13px;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
}

.score-panel {
  margin-bottom: 20px;
}

.overall-score {
  display: flex;
  gap: 36px;
  align-items: center;
}

.big-score {
  font-size: 30px;
  font-weight: 600;
  line-height: 1.2;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
}

.overall-feedback {
  flex: 1;
  margin: 0;
  font-size: 14px;
  line-height: 1.7;
  color: var(--ink-2);
}

.two-col {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  margin-bottom: 20px;
}

.plain-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.plain-list li {
  padding: 9px 0 9px 14px;
  border-bottom: 1px solid var(--line);
  position: relative;
  font-size: 13px;
  line-height: 1.6;
  color: var(--ink-2);
}

.plain-list li:first-child { padding-top: 0; }
.plain-list li:last-child { border-bottom: none; padding-bottom: 0; }

.plain-list li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 17px;
  width: 5px;
  height: 1px;
  background: var(--muted);
}

.plain-list li:first-child::before { top: 8px; }

.answer-detail {
  padding: 20px 0;
  border-bottom: 1px solid var(--line);
}

.answer-detail:first-of-type { padding-top: 0; }
.answer-detail:last-child { border-bottom: none; padding-bottom: 0; }

.answer-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.answer-q-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--ink);
}

.answer-score {
  font-size: 13px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.score-high { color: var(--accent); }
.score-mid { color: var(--warn); }
.score-low { color: var(--danger); }

.answer-q {
  font-size: 14px;
  line-height: 1.7;
  color: var(--ink);
  margin-bottom: 14px;
}

.answer-block {
  margin-bottom: 12px;
}

.answer-label {
  font-size: 12px;
  color: var(--muted);
  margin-bottom: 4px;
}

.answer-text {
  padding: 10px 0 10px 12px;
  border-left: 1px solid var(--line-strong);
  font-size: 13px;
  line-height: 1.7;
  color: var(--ink-2);
  white-space: pre-wrap;
}

.waiting-panel {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-top: 20px;
}

.waiting-icon {
  color: var(--muted);
  margin-top: 2px;
}

.waiting-panel h3 {
  margin: 0 0 4px;
  font-size: 14px;
  font-weight: 600;
  color: var(--ink);
}

.waiting-panel p {
  margin: 0;
  font-size: 13px;
  color: var(--muted);
}

@media (max-width: 820px) {
  .two-col {
    grid-template-columns: 1fr;
  }
  .overall-score {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
