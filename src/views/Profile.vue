<template>
  <div class="profile">
    <div class="page-head">
      <div>
        <h2>个人中心</h2>
        <p class="page-sub">账号资料与使用数据</p>
      </div>
    </div>

    <div class="dossier">
      <!-- 身份栏 -->
      <aside class="rail">
        <div class="avatar">{{ avatarText }}</div>
        <div class="rail-name">{{ userStore.username || '用户' }}</div>
        <div class="rail-role">普通用户</div>
        <div class="rail-divider"></div>
        <div class="rail-meta">
          <span>注册时间</span>
          <strong>{{ registerTime || '-' }}</strong>
        </div>
      </aside>

      <!-- 数据 -->
      <section class="body">
        <div class="block">
          <h3 class="section-title">数据概览</h3>
          <div class="overview-strip">
            <div class="overview-item">
              <div class="ov-num">{{ resumeCount }}</div>
              <div class="ov-label">简历</div>
            </div>
            <div class="overview-item">
              <div class="ov-num">{{ interviewCount }}</div>
              <div class="ov-label">面试</div>
            </div>
            <div class="overview-item">
              <div class="ov-num">{{ completedCount }}</div>
              <div class="ov-label">已完成评估</div>
            </div>
          </div>
        </div>

        <div class="block last">
          <h3 class="section-title">简历评分分布</h3>
          <RingChart :data="scoreStats" v-if="scoreStats.length" />
          <div v-else class="empty-text">上传简历并评分后，这里会显示评分分布</div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import RingChart from '../components/RingChart.vue'
import { useUserStore } from '../store/user'
import { getResumeList } from '../api/resume'
import { getInterviewList } from '../api/interview'

const userStore = useUserStore()
const avatarText = computed(() => (userStore.username || '用').slice(0, 1).toUpperCase())
const resumeCount = ref(0)
const interviewCount = ref(0)
const completedCount = ref(0)
const registerTime = ref('')
const scoreStats = ref([])

onMounted(async () => {
  try {
    const r = await getResumeList({ pageNum: 1, pageSize: 999 })
    if (r.code === 200) {
      const records = r.data.records || []
      resumeCount.value = records.length

      const ranges = { '优秀 (80+)': 0, '良好 (60-79)': 0, '一般 (<60)': 0 }
      records.forEach(item => {
        const s = item.latestScore
        if (s >= 80) ranges['优秀 (80+)']++
        else if (s >= 60) ranges['良好 (60-79)']++
        else if (s != null) ranges['一般 (<60)']++
      })
      scoreStats.value = Object.entries(ranges).map(([name, value]) => ({ name, value })).filter(d => d.value > 0)
    }
  } catch {}

  try {
    const i = await getInterviewList()
    if (i.code === 200 && Array.isArray(i.data)) {
      interviewCount.value = i.data.length
      completedCount.value = i.data.filter(x => x.evaluateStatus === 'COMPLETED').length
    }
  } catch {}
})
</script>

<style scoped>
.profile {
  max-width: 1000px;
  margin: 0 auto;
}

.dossier {
  display: grid;
  grid-template-columns: 240px minmax(0, 1fr);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  overflow: hidden;
}

.rail {
  background: var(--surface-2);
  border-right: 1px solid var(--line);
  padding: 36px 24px;
  text-align: center;
}

.avatar {
  width: 72px;
  height: 72px;
  margin: 0 auto;
  border-radius: 50%;
  background: var(--accent-soft);
  border: 1px solid var(--accent-line);
  color: var(--accent);
  font-size: 26px;
  font-weight: 600;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.rail-name {
  margin-top: 14px;
  font-size: 16px;
  font-weight: 600;
  color: var(--ink);
  word-break: break-all;
}

.rail-role {
  margin-top: 4px;
  font-size: 12px;
  color: var(--muted);
}

.rail-divider {
  margin: 24px 0 16px;
  border-top: 1px solid var(--line);
}

.rail-meta {
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 12px;
  color: var(--muted);
}

.rail-meta strong {
  font-weight: 600;
  color: var(--ink-2);
  font-variant-numeric: tabular-nums;
}

.body {
  padding: 28px 32px;
}

.block {
  padding-bottom: 24px;
  margin-bottom: 24px;
  border-bottom: 1px solid var(--line);
}

.block.last {
  padding-bottom: 0;
  margin-bottom: 0;
  border-bottom: none;
}

.block .section-title {
  margin-bottom: 14px;
}

.overview-strip {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
}

.overview-item {
  padding: 0 24px;
  border-right: 1px solid var(--line);
}

.overview-item:first-child { padding-left: 0; }
.overview-item:last-child { border-right: none; }

.ov-num {
  font-size: 28px;
  font-weight: 600;
  color: var(--ink);
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}

.ov-label {
  margin-top: 4px;
  font-size: 12px;
  color: var(--muted);
}

@media (max-width: 760px) {
  .dossier {
    grid-template-columns: 1fr;
  }
  .rail {
    border-right: none;
    border-bottom: 1px solid var(--line);
  }
}
</style>
