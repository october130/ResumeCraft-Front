<template>
  <div class="analytics">
    <div class="page-head">
      <div>
        <h2>数据分析</h2>
        <p class="page-sub">简历评分与面试完成情况</p>
      </div>
    </div>

    <!-- 概览 -->
    <div class="stats-strip">
      <div class="stat-cell">
        <div class="stat-label">简历总数</div>
        <div class="stat-num">{{ totalResumes }}</div>
      </div>
      <div class="stat-cell">
        <div class="stat-label">面试总数</div>
        <div class="stat-num">{{ totalInterviews }}</div>
      </div>
      <div class="stat-cell">
        <div class="stat-label">已完成评估</div>
        <div class="stat-num">{{ completedEval }}</div>
      </div>
      <div class="stat-cell">
        <div class="stat-label">平均评分</div>
        <div class="stat-num">{{ avgScore || '-' }}</div>
      </div>
    </div>

    <div class="grid-row">
      <div class="panel">
        <h3 class="section-title">面试状态分布</h3>
        <RingChart :data="statusData" v-if="statusData.length" />
        <div v-else class="empty-text">暂无数据</div>
      </div>
      <div class="panel">
        <h3 class="section-title">简历评分分布</h3>
        <RingChart :data="scoreDistData" v-if="scoreDistData.length" />
        <div v-else class="empty-text">暂无数据</div>
      </div>
    </div>

    <div class="panel">
      <h3 class="section-title">技能方向统计</h3>
      <div v-if="skillStats.length" class="skill-list">
        <div v-for="s in skillStats" :key="s.name" class="skill-item">
          <span class="skill-name">{{ s.name }}</span>
          <span class="skill-count">{{ s.count }} 场面试</span>
        </div>
      </div>
      <div v-else class="empty-text">暂无数据</div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import RingChart from '../components/RingChart.vue'
import { getResumeList } from '../api/resume'
import { getInterviewList } from '../api/interview'

const totalResumes = ref(0)
const totalInterviews = ref(0)
const completedEval = ref(0)
const avgScore = ref(0)
const statusData = ref([])
const scoreDistData = ref([])
const skillStats = ref([])

onMounted(async () => {
  try {
    const r = await getResumeList({ pageNum: 1, pageSize: 999 })
    if (r.code === 200) {
      const records = r.data.records || []
      totalResumes.value = r.data.total || records.length

      const ranges = { '优秀 (80+)': 0, '良好 (60-79)': 0, '一般 (<60)': 0 }
      records.forEach(item => {
        const s = item.latestScore
        if (s >= 80) ranges['优秀 (80+)']++
        else if (s >= 60) ranges['良好 (60-79)']++
        else if (s != null) ranges['一般 (<60)']++
      })
      scoreDistData.value = Object.entries(ranges).map(([name, value]) => ({ name, value })).filter(d => d.value > 0)
    }
  } catch {}

  try {
    const i = await getInterviewList()
    if (i.code === 200 && Array.isArray(i.data)) {
      totalInterviews.value = i.data.length
      completedEval.value = i.data.filter(x => x.evaluateStatus === 'COMPLETED').length

      const scored = i.data.filter(x => x.overallScore != null)
      avgScore.value = scored.length ? Math.round(scored.reduce((a, b) => a + b.overallScore, 0) / scored.length) : 0

      const sMap = { CREATED: '待开始', IN_PROGRESS: '进行中', COMPLETED: '待评估', EVALUATED: '已完成' }
      const counts = {}
      i.data.forEach(x => {
        const key = sMap[x.status] || x.status
        counts[key] = (counts[key] || 0) + 1
      })
      statusData.value = Object.entries(counts).map(([name, value]) => ({ name, value }))

      const skillMap = {}
      i.data.forEach(x => {
        const label = { 'java-backend': 'Java 后端', frontend: '前端开发', python: 'Python', go: 'Go 开发', algorithm: '数据结构与算法' }[x.skillId] || x.skillId || '综合'
        skillMap[label] = (skillMap[label] || 0) + 1
      })
      skillStats.value = Object.entries(skillMap).map(([name, count]) => ({ name, count }))
    }
  } catch {}
})
</script>

<style scoped>
.analytics {
  max-width: 1280px;
  margin: 0 auto;
}

.stats-strip {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  margin-bottom: 20px;
}

.stat-cell {
  padding: 20px 24px;
  border-right: 1px solid var(--line);
}

.stat-cell:last-child {
  border-right: none;
}

.stat-label {
  font-size: 12px;
  color: var(--muted);
}

.stat-num {
  margin-top: 6px;
  font-size: 28px;
  font-weight: 600;
  color: var(--ink);
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}

.grid-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  margin-bottom: 20px;
}

.skill-list {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  column-gap: 32px;
}

.skill-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 11px 0;
  border-bottom: 1px solid var(--line);
}

.skill-name {
  font-size: 13px;
  color: var(--ink);
}

.skill-count {
  font-size: 13px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

@media (max-width: 900px) {
  .grid-row {
    grid-template-columns: 1fr;
  }
  .stats-strip {
    grid-template-columns: repeat(2, 1fr);
  }
  .stat-cell:nth-child(2) {
    border-right: none;
  }
  .stat-cell:nth-child(1),
  .stat-cell:nth-child(2) {
    border-bottom: 1px solid var(--line);
  }
  .skill-list {
    grid-template-columns: 1fr;
  }
}
</style>
