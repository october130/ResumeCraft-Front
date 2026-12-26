<template>
  <div class="interview-list">
    <div class="page-head">
      <div>
        <h2>面试记录</h2>
        <p class="page-sub">共 {{ list.length }} 场面试</p>
      </div>
      <el-button type="primary" @click="showCreateDialog = true">
        <el-icon><Plus /></el-icon> 创建面试
      </el-button>
    </div>

    <!-- 创建面试对话框 -->
    <el-dialog v-model="showCreateDialog" title="创建面试" width="480px">
      <el-form :model="createForm" label-width="88px">
        <el-form-item label="技能方向" required>
          <el-select v-model="createForm.skillId" placeholder="选择技能方向" style="width: 100%">
            <el-option label="Java 后端" value="java-backend" />
            <el-option label="前端开发" value="frontend" />
            <el-option label="Python" value="python" />
            <el-option label="Go 开发" value="go" />
            <el-option label="数据结构与算法" value="algorithm" />
          </el-select>
        </el-form-item>
        <el-form-item label="难度" required>
          <el-radio-group v-model="createForm.difficulty">
            <el-radio value="junior">初级</el-radio>
            <el-radio value="mid">中级</el-radio>
            <el-radio value="senior">高级</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="题目数量" required>
          <el-select v-model="createForm.questionCount" style="width: 100%">
            <el-option label="3 题" :value="3" />
            <el-option label="5 题" :value="5" />
            <el-option label="8 题" :value="8" />
            <el-option label="10 题" :value="10" />
          </el-select>
        </el-form-item>
        <el-form-item label="关联简历">
          <el-select v-model="createForm.resumeId" placeholder="可选，关联简历" clearable style="width: 100%">
            <el-option v-for="r in resumeList" :key="r.resumeId" :label="r.fileName" :value="r.resumeId" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showCreateDialog = false">取消</el-button>
        <el-button type="primary" :loading="creating" @click="handleCreate">开始面试</el-button>
      </template>
    </el-dialog>

    <!-- 面试列表 -->
    <div class="panel table-panel">
      <el-table :data="list" v-loading="loading" stripe style="width: 100%">
        <el-table-column label="技能方向" min-width="140">
          <template #default="{ row }">{{ skillLabel(row.skillId) }}</template>
        </el-table-column>
        <el-table-column label="难度" width="80">
          <template #default="{ row }">{{ diffText(row.difficulty) }}</template>
        </el-table-column>
        <el-table-column label="题目数" width="80" prop="totalQuestions" />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <span class="state" :class="statusClass(row.status)">{{ statusText(row.status) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="评估" width="100">
          <template #default="{ row }">
            <span class="state" :class="evalClass(row.evaluationStatus)">{{ evalText(row.evaluationStatus) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="评分" width="80">
          <template #default="{ row }">
            <span v-if="row.overallScore != null" :style="{ color: scoreColor(row.overallScore), fontWeight: 600, fontVariantNumeric: 'tabular-nums' }">{{ row.overallScore }}</span>
            <span v-else class="no-score">-</span>
          </template>
        </el-table-column>
        <el-table-column label="创建时间" width="170" prop="createdAt" />
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button v-if="row.status === 'IN_PROGRESS' || row.status === 'CREATED'" text type="primary"
              @click="$router.push(`/interview/session/${row.sessionId}`)">继续答题</el-button>
            <el-button v-else text type="primary"
              @click="$router.push(`/interview/report/${row.sessionId}`)">查看报告</el-button>
            <el-button text type="danger" @click="handleDelete(row.sessionId)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getInterviewList, createSession, deleteSession } from '../api/interview'
import { getResumeList } from '../api/resume'

const router = useRouter()
const list = ref([])
const loading = ref(false)
const showCreateDialog = ref(false)
const creating = ref(false)
const resumeList = ref([])
const createForm = ref({ skillId: 'java-backend', difficulty: 'junior', questionCount: 5, resumeId: null })

onMounted(() => {
  fetchList()
  fetchResumes()
})

async function fetchList() {
  loading.value = true
  try {
    const res = await getInterviewList()
    if (res.code === 200) list.value = res.data || []
  } finally {
    loading.value = false
  }
}

async function fetchResumes() {
  try {
    const res = await getResumeList({ pageNum: 1, pageSize: 999 })
    if (res.code === 200) resumeList.value = res.data.records || []
  } catch {}
}

async function handleCreate() {
  if (!createForm.value.skillId || !createForm.value.difficulty) {
    ElMessage.warning('请选择技能方向和难度')
    return
  }
  creating.value = true
  try {
    const res = await createSession(createForm.value)
    if (res.code === 200) {
      const sessionData = res.data
      localStorage.setItem(`session_${sessionData.sessionId}`, JSON.stringify(sessionData))
      ElMessage.success('面试创建成功')
      showCreateDialog.value = false
      router.push(`/interview/session/${sessionData.sessionId}`)
    }
  } finally {
    creating.value = false
  }
}

async function handleDelete(sessionId) {
  await ElMessageBox.confirm('确定删除该面试记录？', '提示')
  const res = await deleteSession(sessionId)
  if (res.code === 200) {
    ElMessage.success('删除成功')
    fetchList()
  }
}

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
function scoreColor(s) {
  if (s >= 80) return 'var(--accent)'
  if (s >= 60) return 'var(--warn)'
  return 'var(--danger)'
}
</script>

<style scoped>
.interview-list {
  max-width: 1280px;
  margin: 0 auto;
}

.table-panel {
  padding: 0;
  overflow: hidden;
}

.no-score {
  color: var(--muted);
}
</style>
