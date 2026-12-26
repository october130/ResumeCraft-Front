<template>
  <div class="resume-scores">
    <div class="page-head">
      <div>
        <h2>评分总览</h2>
        <p class="page-sub">所有已评分简历的汇总</p>
      </div>
    </div>

    <div class="panel table-panel" v-loading="loading">
      <div v-if="!loading && flatScores.length === 0" class="empty-text">暂无评分数据</div>

      <el-table v-else :data="flatScores" stripe>
        <el-table-column label="简历" min-width="200">
          <template #default="{ row }">{{ row.fileName }}</template>
        </el-table-column>
        <el-table-column label="总分" width="80">
          <template #default="{ row }">
            <span :style="{ color: scoreColor(row.overallScore), fontWeight: 600, fontVariantNumeric: 'tabular-nums' }">{{ row.overallScore }}</span>
          </template>
        </el-table-column>
        <el-table-column label="内容" width="70" prop="contentScore" />
        <el-table-column label="结构" width="70" prop="structureScore" />
        <el-table-column label="技能匹配" width="80" prop="skillMatchScore" />
        <el-table-column label="表达" width="70" prop="expressionScore" />
        <el-table-column label="项目" width="70" prop="projectScore" />
        <el-table-column label="时间" width="160" prop="analyzedAt" />
        <el-table-column label="操作" width="80">
          <template #default="{ row }">
            <el-button text type="primary" @click="$router.push(`/resume/${row.resumeId}`)">详情</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getResumeList } from '../api/resume'

const loading = ref(false)
const flatScores = ref([])
const allResumes = ref([])

onMounted(async () => {
  loading.value = true
  try {
    const r = await getResumeList({ pageNum: 1, pageSize: 999 })
    if (r.code === 200) {
      allResumes.value = r.data.records || []
      const promises = allResumes.value
        .filter(item => item.latestScore != null)
        .map(async (item) => {
          return {
            resumeId: item.resumeId,
            fileName: item.fileName,
            overallScore: item.latestScore,
            contentScore: '-',
            structureScore: '-',
            skillMatchScore: '-',
            expressionScore: '-',
            projectScore: '-',
            analyzedAt: item.uploadTime
          }
        })
      flatScores.value = await Promise.all(promises)
    }
  } finally { loading.value = false }
})

function scoreColor(s) { return s >= 80 ? 'var(--accent)' : s >= 60 ? 'var(--warn)' : 'var(--danger)' }
</script>

<style scoped>
.resume-scores {
  max-width: 1280px;
  margin: 0 auto;
}

.table-panel {
  padding: 0;
  overflow: hidden;
}
</style>
