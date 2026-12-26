<template>
  <div class="resume-detail" v-loading="loading">
    <div class="page-head">
      <div class="head-left">
        <el-button text class="back-btn" @click="$router.push('/resume')">
          <el-icon><ArrowLeft /></el-icon> 返回
        </el-button>
        <h2>简历分析报告</h2>
      </div>
      <el-button type="primary" @click="handleExport">导出 PDF</el-button>
    </div>

    <!-- 基本信息 -->
    <div class="panel info-panel" v-if="detail.resumeInfo">
      <div class="meta-row">
        <div class="meta-item">
          <span class="meta-label">文件名</span>
          <span class="meta-value">{{ detail.resumeInfo.fileName }}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">类型</span>
          <span class="meta-value">{{ detail.resumeInfo.fileType?.toUpperCase() }}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">上传时间</span>
          <span class="meta-value">{{ detail.resumeInfo.uploadTime }}</span>
        </div>
        <el-button
          v-if="detail.resumeInfo.resumeText"
          text
          type="primary"
          @click="showText = !showText"
        >
          {{ showText ? '收起原文' : '查看原文' }}
        </el-button>
      </div>
      <pre v-if="showText" class="resume-text">{{ detail.resumeInfo.resumeText }}</pre>
    </div>

    <!-- 评分概览 -->
    <div class="panel score-panel" v-if="latestEval">
      <h3 class="section-title">评分概览 <span class="total-score">总分 {{ latestEval.overallScore }}</span></h3>
      <div class="score-layout">
        <div class="radar-col">
          <ResumeRadar :scores="latestEval" />
        </div>
        <div class="score-col">
          <p v-if="latestEval.summary" class="summary-text">{{ latestEval.summary }}</p>
          <div class="score-lines">
            <div class="score-line"><span>内容完整性</span><strong>{{ latestEval.contentScore }}/25</strong></div>
            <div class="score-line"><span>结构清晰度</span><strong>{{ latestEval.structureScore }}/20</strong></div>
            <div class="score-line"><span>技能匹配度</span><strong>{{ latestEval.skillMatchScore }}/25</strong></div>
            <div class="score-line"><span>表达专业性</span><strong>{{ latestEval.expressionScore }}/15</strong></div>
            <div class="score-line"><span>项目经验</span><strong>{{ latestEval.projectScore }}/15</strong></div>
          </div>
        </div>
      </div>
    </div>

    <!-- 优点 & 建议 -->
    <div class="two-col" v-if="latestEval">
      <div class="panel">
        <h3 class="section-title">优点</h3>
        <ul v-if="latestEval.strengths?.length" class="plain-list">
          <li v-for="(s, i) in latestEval.strengths" :key="i">{{ s }}</li>
        </ul>
        <div v-else class="empty-text">暂无数据</div>
      </div>
      <div class="panel">
        <h3 class="section-title">改进建议</h3>
        <div v-if="latestEval.suggestions?.length">
          <div v-for="(s, i) in latestEval.suggestions" :key="i" class="suggestion-item">
            <div class="suggestion-head">
              <span class="suggestion-cat">{{ s.category }}</span>
              <span v-if="s.priority === 'HIGH'" class="priority-high">高优先级</span>
            </div>
            <div class="suggestion-issue">{{ s.issue }}</div>
            <div class="suggestion-rec">{{ s.recommendation }}</div>
          </div>
        </div>
        <div v-else class="empty-text">暂无数据</div>
      </div>
    </div>

    <!-- 历史评分 -->
    <div class="panel history-panel" v-if="detail.evaluations?.length > 1">
      <h3 class="section-title">历史评分记录</h3>
      <div v-for="evalItem in detail.evaluations" :key="evalItem.evaluationId" class="history-item">
        <span class="history-time">{{ formatTime(evalItem.analyzedAt) }}</span>
        <span class="history-score" :class="scoreClass(evalItem.overallScore)">{{ evalItem.overallScore }} 分</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getResumeDetail, exportPdf } from '../api/resume'
import ResumeRadar from '../components/ResumeRadar.vue'

const route = useRoute()
const loading = ref(false)
const detail = ref({})
const showText = ref(false)

const latestEval = computed(() => {
  const evals = detail.value.evaluations
  return evals?.length ? evals[0] : null
})

onMounted(async () => {
  loading.value = true
  try {
    const res = await getResumeDetail(route.params.id)
    if (res.code === 200) {
      detail.value = res.data
    }
  } finally {
    loading.value = false
  }
})

async function handleExport() {
  try {
    const res = await exportPdf(route.params.id)
    const url = window.URL.createObjectURL(new Blob([res]))
    const link = document.createElement('a')
    link.href = url
    link.download = '简历分析报告.pdf'
    link.click()
    URL.revokeObjectURL(url)
    ElMessage.success('导出成功')
  } catch {
    ElMessage.error('导出失败')
  }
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
.resume-detail {
  max-width: 1100px;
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
  align-items: center;
  gap: 28px;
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

.resume-text {
  margin-top: 16px;
  padding: 16px;
  background: var(--surface-2);
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  font-size: 13px;
  line-height: 1.7;
  color: var(--ink-2);
  max-height: 320px;
  overflow-y: auto;
  white-space: pre-wrap;
  font-family: inherit;
}

.score-panel {
  margin-bottom: 20px;
}

.total-score {
  margin-left: 8px;
  font-weight: 400;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.score-layout {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 32px;
  align-items: start;
}

.radar-col {
  padding-top: 8px;
}

.summary-text {
  margin: 0 0 16px;
  font-size: 13px;
  line-height: 1.7;
  color: var(--ink-2);
}

.score-lines {
  border-top: 1px solid var(--line);
}

.score-line {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 0;
  border-bottom: 1px solid var(--line);
  font-size: 13px;
}

.score-line span {
  color: var(--ink-2);
}

.score-line strong {
  color: var(--ink);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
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

.plain-list li:last-child {
  border-bottom: none;
}

.plain-list li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 17px;
  width: 5px;
  height: 1px;
  background: var(--muted);
}

.suggestion-item {
  padding: 12px 0;
  border-bottom: 1px solid var(--line);
}

.suggestion-item:first-child {
  padding-top: 0;
}

.suggestion-item:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.suggestion-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}

.suggestion-cat {
  font-size: 12px;
  color: var(--muted);
}

.priority-high {
  font-size: 12px;
  color: var(--danger);
}

.suggestion-issue {
  font-size: 13px;
  color: var(--ink);
  line-height: 1.6;
}

.suggestion-rec {
  margin-top: 2px;
  font-size: 13px;
  color: var(--muted);
  line-height: 1.6;
}

.history-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 9px 0;
  border-bottom: 1px solid var(--line);
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}

.history-item:last-child {
  border-bottom: none;
}

.history-time {
  color: var(--ink-2);
}

.score-high { color: var(--accent); font-weight: 600; }
.score-mid { color: var(--warn); font-weight: 600; }
.score-low { color: var(--danger); font-weight: 600; }

@media (max-width: 820px) {
  .score-layout,
  .two-col {
    grid-template-columns: 1fr;
  }
}
</style>
