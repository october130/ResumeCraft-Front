<template>
  <div class="dashboard">
    <!-- 动态主视觉：能力信号盘 + 问候与快捷操作 + 近期面试评分轨迹 -->
    <section class="hero" :class="{ 'is-ready': heroReady }">
      <div class="hero-copy">
        <p class="hero-eyebrow"><span class="hero-mark"></span>职达工作台 · CAREER SIGNAL</p>
        <h2 class="hero-title">你好，{{ userStore.username || '用户' }}</h2>
        <p class="hero-sub">查看简历与面试进度，或开始新的任务。</p>
        <div class="head-actions">
          <el-button @click="$router.push('/resume/upload')">
            <el-icon><Upload /></el-icon> 上传简历
          </el-button>
          <el-button type="primary" @click="$router.push('/interview/create')">
            <el-icon><Plus /></el-icon> 创建面试
          </el-button>
        </div>

        <!-- 近期面试评分轨迹：仅使用最近面试的真实 overallScore，按时间由旧到新连线 -->
        <div v-if="scoreTrace.length >= 2" class="trace">
          <div class="trace-head">
            <span class="trace-label">近期面试评分</span>
            <span class="trace-value">{{ scoreTrace[scoreTrace.length - 1] }}<span class="trace-unit"> / 100</span></span>
          </div>
          <svg class="trace-svg" :viewBox="`0 0 ${TRACE_W} ${TRACE_H}`" aria-hidden="true">
            <line v-for="gy in [4, 22, 40]" :key="gy" x1="0" :y1="gy" :x2="TRACE_W" :y2="gy" class="trace-guide" />
            <polyline
              class="trace-line"
              :points="tracePointsAttr"
              pathLength="1"
              :style="{ strokeDashoffset: 1 - drawP }"
            />
            <circle
              v-for="(pt, i) in tracePts"
              :key="i"
              :cx="pt.x"
              :cy="pt.y"
              r="2.2"
              class="trace-dot"
              :style="{ opacity: dotOpacity(i) }"
            />
          </svg>
        </div>
      </div>

      <!-- 能力信号盘：同心圆弧分别展示 简历 / 面试 / 评估 的相对量，中心为真实平均评分 -->
      <div class="signal" aria-hidden="true">
        <div class="signal-head">
          <span class="signal-title">能力信号</span>
          <span class="signal-meta">RING · {{ String(shown.interview).padStart(2, '0') }}</span>
        </div>
        <svg class="signal-svg" viewBox="0 0 320 164">
          <line
            v-for="(tk, i) in signalTicks"
            :key="i"
            :x1="tk.x1"
            :y1="tk.y1"
            :x2="tk.x2"
            :y2="tk.y2"
            class="signal-tick"
            :class="{ 'is-major': tk.major }"
          />
          <circle v-for="r in [68, 52, 36]" :key="r" cx="160" cy="82" :r="r" class="signal-ring" />
          <line x1="78" y1="82" x2="242" y2="82" class="signal-axis" />
          <line x1="160" y1="0" x2="160" y2="164" class="signal-axis" />
          <g transform="rotate(-90 160 82)">
            <circle
              v-for="arc in signalArcs"
              :key="arc.key"
              cx="160"
              cy="82"
              :r="arc.r"
              class="signal-arc"
              :stroke="arc.color"
              pathLength="1"
              stroke-dasharray="1"
              :stroke-dashoffset="1 - arc.ratio * drawP"
            />
          </g>
          <template v-for="arc in signalArcs" :key="arc.key + '-node'">
            <template v-if="arcEnd(arc)">
              <circle
                :cx="arcEnd(arc).x"
                :cy="arcEnd(arc).y"
                r="4.6"
                class="signal-ping"
                :stroke="arc.color"
                :style="{ animationDelay: arc.delay }"
              />
              <circle
                :cx="arcEnd(arc).x"
                :cy="arcEnd(arc).y"
                r="2.3"
                :fill="arc.color"
                :style="{ opacity: nodeOpacity }"
              />
            </template>
          </template>
          <text x="160" y="85" text-anchor="middle" class="signal-value">{{ avgDisplay }}</text>
          <text x="160" y="103" text-anchor="middle" class="signal-caption">平均评分</text>
        </svg>
        <div class="signal-legend">
          <span class="legend-item"><i class="swatch swatch-1"></i>简历 <b>{{ shown.resume }}</b></span>
          <span class="legend-item"><i class="swatch swatch-2"></i>面试 <b>{{ shown.interview }}</b></span>
          <span class="legend-item"><i class="swatch swatch-3"></i>评估 <b>{{ shown.evaluated }}</b></span>
        </div>
      </div>
      <span class="hero-sweep" aria-hidden="true"></span>
    </section>

    <!-- 统计 -->
    <div class="stats-strip">
      <div class="stat-cell">
        <div class="stat-label">简历总数</div>
        <div class="stat-num">{{ shown.resume }}</div>
      </div>
      <div class="stat-cell">
        <div class="stat-label">面试次数</div>
        <div class="stat-num">{{ shown.interview }}</div>
      </div>
      <div class="stat-cell">
        <div class="stat-label">已完成评估</div>
        <div class="stat-num">{{ shown.evaluated }}</div>
      </div>
      <div class="stat-cell">
        <div class="stat-label">平均评分</div>
        <div class="stat-num">{{ avgDisplay }}</div>
      </div>
    </div>

    <!-- 图表与快捷入口 -->
    <div class="grid-row">
      <div class="panel chart-panel">
        <h3 class="section-title">面试状态分布</h3>
        <RingChart :data="interviewStats" v-if="interviewStats.length" />
        <div v-else class="empty-text">暂无面试数据</div>
      </div>
      <div class="panel quick-panel">
        <h3 class="section-title">快捷入口</h3>
        <div class="quick-list">
          <div class="quick-item" @click="$router.push('/resume')">
            <el-icon :size="16"><List /></el-icon>
            <span class="quick-name">全部简历</span>
            <el-icon :size="12" class="quick-arrow"><ArrowRight /></el-icon>
          </div>
          <div class="quick-item" @click="$router.push('/interview')">
            <el-icon :size="16"><ChatDotSquare /></el-icon>
            <span class="quick-name">面试记录</span>
            <el-icon :size="12" class="quick-arrow"><ArrowRight /></el-icon>
          </div>
          <div class="quick-item" @click="$router.push('/interview/reports')">
            <el-icon :size="16"><DocumentChecked /></el-icon>
            <span class="quick-name">评估报告</span>
            <el-icon :size="12" class="quick-arrow"><ArrowRight /></el-icon>
          </div>
          <div class="quick-item" @click="$router.push('/analytics')">
            <el-icon :size="16"><DataAnalysis /></el-icon>
            <span class="quick-name">数据分析</span>
            <el-icon :size="12" class="quick-arrow"><ArrowRight /></el-icon>
          </div>
          <div class="quick-item" @click="$router.push('/knowledge')">
            <el-icon :size="16"><Notebook /></el-icon>
            <span class="quick-name">知识库</span>
            <el-icon :size="12" class="quick-arrow"><ArrowRight /></el-icon>
          </div>
        </div>
      </div>
    </div>

    <!-- 最近面试 -->
    <div class="panel recent-panel">
      <div class="panel-head">
        <h3 class="section-title">最近面试</h3>
        <el-button text type="primary" @click="$router.push('/interview')">
          查看全部 <el-icon><ArrowRight /></el-icon>
        </el-button>
      </div>
      <el-table
        v-if="recentInterviews.length"
        :data="recentInterviews"
        stripe
        @row-click="goInterview"
        class="recent-table"
      >
        <el-table-column label="技能方向">
          <template #default="{ row }">{{ skillLabel(row.skillId) }}</template>
        </el-table-column>
        <el-table-column label="难度" width="100">
          <template #default="{ row }">{{ diffLabel(row.difficulty) }}</template>
        </el-table-column>
        <el-table-column label="题数" width="80" prop="totalQuestions" />
        <el-table-column label="状态" width="120">
          <template #default="{ row }">
            <span class="state" :class="statusClass(row.status)">{{ statusText(row.status) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="评分" width="100">
          <template #default="{ row }">
            <span v-if="row.overallScore != null" class="score-cell" :class="scoreClass(row.overallScore)">
              {{ row.overallScore }}
            </span>
            <span v-else class="no-score">-</span>
          </template>
        </el-table-column>
        <el-table-column label="时间" width="170" prop="createdAt" />
      </el-table>
      <div v-else class="empty-text">暂无面试记录</div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '../store/user'
import RingChart from '../components/RingChart.vue'
import { getResumeList } from '../api/resume'
import { getInterviewList } from '../api/interview'

const router = useRouter()
const userStore = useUserStore()
const resumeCount = ref(0)
const interviewCount = ref(0)
const evaluatedCount = ref(0)
const avgScore = ref(0)
const recentInterviews = ref([])
const interviewStats = ref([])

/* ---------- 动效状态：数字一次性滚动、信号弧与轨迹绘制进度 ---------- */
const TRACE_W = 240
const TRACE_H = 44
const SIGNAL_CX = 160
const SIGNAL_CY = 82

const scoreTrace = ref([])
const heroReady = ref(false)
const drawP = ref(0)
const shown = reactive({ resume: 0, interview: 0, evaluated: 0, avg: 0 })
const avgDisplay = computed(() => (avgScore.value ? shown.avg : '-'))

// 刻度环：60 根细刻度，每 5 根加长
const signalTicks = Array.from({ length: 60 }, (_, i) => {
  const a = (i / 60) * Math.PI * 2
  const major = i % 5 === 0
  const r1 = major ? 70 : 73.5
  const r2 = 78
  return {
    major,
    x1: (SIGNAL_CX + Math.cos(a) * r1).toFixed(2),
    y1: (SIGNAL_CY + Math.sin(a) * r1).toFixed(2),
    x2: (SIGNAL_CX + Math.cos(a) * r2).toFixed(2),
    y2: (SIGNAL_CY + Math.sin(a) * r2).toFixed(2)
  }
})

// 三条弧线长度取真实计数相对于三者最大值的比例（仅做相对比较，不构造数据）
const ringMax = computed(() => Math.max(resumeCount.value, interviewCount.value, 1))
const signalArcs = computed(() => [
  { key: 'resume', r: 68, ratio: Math.min(1, resumeCount.value / ringMax.value), color: '#1f3a5f', delay: '0s' },
  { key: 'interview', r: 52, ratio: Math.min(1, interviewCount.value / ringMax.value), color: '#47678f', delay: '0.9s' },
  { key: 'evaluated', r: 36, ratio: Math.min(1, evaluatedCount.value / ringMax.value), color: '#7f92aa', delay: '1.8s' }
])

const nodeOpacity = computed(() => Math.min(1, Math.max(0, (drawP.value - 0.72) / 0.28)))

function arcEnd(arc) {
  if (!arc.ratio || arc.ratio <= 0) return null
  const rad = ((-90 + 360 * arc.ratio) * Math.PI) / 180
  return {
    x: +(SIGNAL_CX + Math.cos(rad) * arc.r).toFixed(2),
    y: +(SIGNAL_CY + Math.sin(rad) * arc.r).toFixed(2)
  }
}

const tracePts = computed(() => {
  const arr = scoreTrace.value
  if (arr.length < 2) return []
  const padX = 4
  const top = 5
  const bottom = TRACE_H - 5
  const n = arr.length
  return arr.map((v, i) => {
    const x = padX + (i / (n - 1)) * (TRACE_W - padX * 2)
    const clamped = Math.max(0, Math.min(100, Number(v) || 0))
    const y = top + (1 - clamped / 100) * (bottom - top)
    return { x: +x.toFixed(2), y: +y.toFixed(2) }
  })
})

const tracePointsAttr = computed(() => tracePts.value.map(p => `${p.x},${p.y}`).join(' '))

function dotOpacity(i) {
  const n = scoreTrace.value.length
  if (!n) return 0
  return Math.max(0, Math.min(1, (drawP.value * (n + 1) - i) / 1.5))
}

let countRaf = 0
let motionQuery = null
let disposed = false

function prefersReduced() {
  return !!(motionQuery && motionQuery.matches)
}

function applyFinal() {
  if (countRaf) {
    cancelAnimationFrame(countRaf)
    countRaf = 0
  }
  shown.resume = resumeCount.value
  shown.interview = interviewCount.value
  shown.evaluated = evaluatedCount.value
  shown.avg = avgScore.value
  drawP.value = 1
  heroReady.value = true
}

function animateNumbers() {
  if (disposed) return
  if (countRaf) {
    cancelAnimationFrame(countRaf)
    countRaf = 0
  }
  if (prefersReduced()) {
    applyFinal()
    return
  }
  const from = { ...shown }
  const to = {
    resume: resumeCount.value,
    interview: interviewCount.value,
    evaluated: evaluatedCount.value,
    avg: avgScore.value
  }
  const DUR = 960
  const start = performance.now()
  const ease = (x) => 1 - Math.pow(1 - x, 3)
  const step = (now) => {
    if (disposed) {
      countRaf = 0
      return
    }
    const p = Math.min(1, Math.max(0, (now - start) / DUR))
    const e = ease(p)
    shown.resume = Math.round(from.resume + (to.resume - from.resume) * e)
    shown.interview = Math.round(from.interview + (to.interview - from.interview) * e)
    shown.evaluated = Math.round(from.evaluated + (to.evaluated - from.evaluated) * e)
    shown.avg = Math.round(from.avg + (to.avg - from.avg) * e)
    drawP.value = Math.min(1, p / 0.82)
    if (p < 1) {
      countRaf = requestAnimationFrame(step)
    } else {
      countRaf = 0
      applyFinal()
    }
  }
  countRaf = requestAnimationFrame(step)
}

function onMotionChange() {
  if (prefersReduced()) applyFinal()
}

onMounted(async () => {
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  if (motionQuery.addEventListener) {
    motionQuery.addEventListener('change', onMotionChange)
  } else if (motionQuery.addListener) {
    motionQuery.addListener(onMotionChange)
  }

  try {
    const res = await getResumeList({ pageNum: 1, pageSize: 999 })
    if (res.code === 200) resumeCount.value = res.data.total || res.data.records?.length || 0
  } catch {}

  try {
    const res = await getInterviewList()
    if (res.code === 200 && Array.isArray(res.data)) {
      const list = res.data
      interviewCount.value = list.length
      evaluatedCount.value = list.filter(i => i.evaluateStatus === 'COMPLETED').length
      recentInterviews.value = list.slice(0, 8)
      // 最近 8 场中带评分的记录，由旧到新排列用于轨迹连线
      scoreTrace.value = list
        .filter(i => i.overallScore != null)
        .slice(0, 8)
        .map(i => i.overallScore)
        .reverse()

      const scored = list.filter(i => i.overallScore != null)
      avgScore.value = scored.length ? Math.round(scored.reduce((a, b) => a + b.overallScore, 0) / scored.length) : 0

      const statusMap = {}
      list.forEach(i => {
        const key = statusText(i.status)
        statusMap[key] = (statusMap[key] || 0) + 1
      })
      interviewStats.value = Object.entries(statusMap).map(([name, value]) => ({ name, value }))
    }
  } catch {}

  animateNumbers()
})

onBeforeUnmount(() => {
  disposed = true
  if (countRaf) {
    cancelAnimationFrame(countRaf)
    countRaf = 0
  }
  if (motionQuery) {
    if (motionQuery.removeEventListener) {
      motionQuery.removeEventListener('change', onMotionChange)
    } else if (motionQuery.removeListener) {
      motionQuery.removeListener(onMotionChange)
    }
  }
})

function skillLabel(id) {
  const map = { 'java-backend': 'Java 后端', frontend: '前端开发', python: 'Python', go: 'Go 开发', algorithm: '数据结构与算法' }
  return map[id] || id || '综合'
}
function diffLabel(d) {
  return { junior: '初级', mid: '中级', senior: '高级' }[d] || d
}
function statusClass(s) {
  return { IN_PROGRESS: 'is-active', FAILED: 'is-error' }[s] || ''
}
function statusText(s) {
  return { CREATED: '待开始', IN_PROGRESS: '进行中', COMPLETED: '待评估', EVALUATED: '已完成' }[s] || s
}
function scoreClass(s) {
  if (s >= 80) return 'score-excellent'
  if (s >= 60) return 'score-good'
  return 'score-normal'
}
function goInterview(row) {
  router.push(`/interview/report/${row.sessionId}`)
}
</script>

<style scoped>
.dashboard {
  max-width: 1280px;
  margin: 0 auto;
}

/* ---------- 主视觉：能力信号盘 ---------- */
.hero {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(236px, 300px);
  gap: 24px;
  align-items: center;
  padding: 24px 28px;
  margin-bottom: 20px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  overflow: hidden;
}

.hero-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 10px;
  font-family: var(--font-mono);
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.14em;
  color: var(--accent);
}

.hero-mark {
  width: 6px;
  height: 6px;
  background: var(--accent);
  flex-shrink: 0;
}

.hero-title {
  margin: 0;
  font-size: 22px;
  font-weight: 600;
  line-height: 1.3;
  color: var(--ink);
}

.hero-sub {
  margin-top: 6px;
  font-size: 13px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.head-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 18px;
}

.hero-sweep {
  position: absolute;
  left: 0;
  bottom: 0;
  width: 24%;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--accent) 42%, var(--accent) 58%, transparent);
  opacity: 0;
  pointer-events: none;
}

.hero.is-ready .hero-sweep {
  opacity: 0.55;
  animation: heroSweep 7.5s linear infinite;
}

@keyframes heroSweep {
  from { transform: translate3d(-100%, 0, 0); }
  to { transform: translate3d(430%, 0, 0); }
}

/* 近期评分轨迹 */
.trace {
  margin-top: 18px;
  padding-top: 12px;
  border-top: 1px solid var(--line);
  max-width: 300px;
}

.trace-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 6px;
}

.trace-label {
  font-size: 11.5px;
  color: var(--muted);
}

.trace-value {
  font-size: 13px;
  font-weight: 600;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
}

.trace-unit {
  font-size: 10.5px;
  font-weight: 400;
  color: var(--muted);
}

.trace-svg {
  display: block;
  width: 100%;
  max-width: 300px;
  height: auto;
  overflow: visible;
}

.trace-guide {
  stroke: var(--line);
  stroke-width: 1;
}

.trace-line {
  fill: none;
  stroke: var(--accent);
  stroke-width: 1.5;
  stroke-linejoin: round;
  stroke-linecap: round;
}

.trace-dot {
  fill: var(--accent);
  stroke: var(--surface);
  stroke-width: 1;
}

/* 能力信号盘 */
.signal {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  padding-left: 22px;
  border-left: 1px solid var(--line);
}

.signal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.signal-title {
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--ink-2);
}

.signal-meta {
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.06em;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.signal-svg {
  display: block;
  width: 100%;
  height: auto;
}

.signal-tick {
  stroke: var(--line-strong);
  stroke-width: 1;
  opacity: 0.65;
}

.signal-tick.is-major {
  stroke: var(--accent);
  opacity: 0.35;
}

.signal-ring {
  fill: none;
  stroke: var(--line);
  stroke-width: 1;
}

.signal-axis {
  stroke: var(--line);
  stroke-width: 1;
  opacity: 0.75;
}

.signal-arc {
  fill: none;
  stroke-width: 3;
  stroke-linecap: butt;
}

.signal-ping {
  fill: none;
  stroke-width: 1;
  opacity: 0;
  transform-box: fill-box;
  transform-origin: center;
  animation: signalPing 2.8s cubic-bezier(0.22, 0.8, 0.3, 1) infinite;
}

@keyframes signalPing {
  0% {
    transform: scale(0.5);
    opacity: 0.55;
  }
  70%,
  100% {
    transform: scale(2.6);
    opacity: 0;
  }
}

.signal-value {
  font-family: var(--font-sans);
  font-size: 24px;
  font-weight: 600;
  letter-spacing: -0.02em;
  fill: var(--ink);
  font-variant-numeric: tabular-nums;
}

.signal-caption {
  font-family: var(--font-sans);
  font-size: 10px;
  letter-spacing: 0.08em;
  fill: var(--muted);
}

.signal-legend {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 14px;
  font-size: 11px;
  color: var(--muted);
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  white-space: nowrap;
}

.legend-item b {
  color: var(--ink-2);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.swatch {
  display: inline-block;
  width: 10px;
  height: 2px;
  border-radius: 1px;
}

.swatch-1 { background: #1f3a5f; }
.swatch-2 { background: #47678f; }
.swatch-3 { background: #7f92aa; }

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

.quick-list {
  display: flex;
  flex-direction: column;
}

.quick-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 4px;
  border-bottom: 1px solid var(--line);
  cursor: pointer;
  color: var(--ink-2);
  font-size: 13px;
  transition: color 0.15s ease, background-color 0.15s ease;
}

.quick-item:last-child {
  border-bottom: none;
}

.quick-item:hover {
  color: var(--accent);
}

.quick-name {
  flex: 1;
}

.quick-arrow {
  color: var(--muted);
}

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.panel-head .section-title {
  margin-bottom: 0;
}

.score-cell {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.score-excellent { color: var(--accent); }
.score-good { color: var(--warn); }
.score-normal { color: var(--danger); }

.no-score {
  color: var(--muted);
}

:deep(.recent-table .el-table__row) {
  cursor: pointer;
}

@media (max-width: 1024px) {
  .hero {
    grid-template-columns: minmax(0, 1fr) 232px;
    gap: 18px;
    padding: 20px 22px;
  }
  .signal {
    padding-left: 16px;
  }
}

@media (max-width: 900px) {
  .hero {
    grid-template-columns: 1fr;
  }
  .signal {
    padding-left: 0;
    padding-top: 14px;
    border-left: none;
    border-top: 1px solid var(--line);
  }
}

@media (max-width: 960px) {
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
}

@media (prefers-reduced-motion: reduce) {
  .hero-sweep {
    display: none;
    animation: none !important;
  }
  .signal-ping {
    animation: none !important;
    opacity: 0;
  }
}
</style>
