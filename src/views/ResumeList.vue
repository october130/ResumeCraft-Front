<template>
  <div class="resume-list">
    <div class="page-head">
      <div>
        <h2>简历列表</h2>
        <p class="page-sub">共 {{ total }} 份简历</p>
      </div>
      <el-upload
        :show-file-list="false"
        :before-upload="handleUpload"
        accept=".pdf,.docx"
      >
        <el-button type="primary" :loading="uploading">
          <el-icon><Upload /></el-icon> 上传简历
        </el-button>
      </el-upload>
    </div>

    <div class="panel table-panel">
      <el-table :data="list" v-loading="loading" stripe style="width: 100%">
        <el-table-column prop="fileName" label="文件名" min-width="200" />
        <el-table-column prop="fileType" label="类型" width="90">
          <template #default="{ row }">
            <span class="file-type">{{ row.fileType?.toUpperCase() }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="fileSize" label="大小" width="100">
          <template #default="{ row }">{{ (row.fileSize / 1024).toFixed(1) }} KB</template>
        </el-table-column>
        <el-table-column prop="parseStatus" label="状态" width="100">
          <template #default="{ row }">
            <span class="state" :class="parseClass(row.parseStatus)">{{ parseText(row.parseStatus) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="latestScore" label="最新评分" width="100">
          <template #default="{ row }">
            <span v-if="row.latestScore" :style="{ color: scoreColor(row.latestScore), fontWeight: 600, fontVariantNumeric: 'tabular-nums' }">{{ row.latestScore }}</span>
            <span v-else class="no-score">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="uploadTime" label="上传时间" width="180" />
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button text type="primary" @click="$router.push(`/resume/${row.resumeId}`)">详情</el-button>
            <el-button text type="danger" @click="handleDelete(row.resumeId)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        v-if="total > 0"
        v-model:current-page="pageNum"
        v-model:page-size="pageSize"
        :total="total"
        layout="prev, pager, next"
        @current-change="fetchList"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getResumeList, deleteResume, uploadResume } from '../api/resume'

const list = ref([])
const loading = ref(false)
const pageNum = ref(1)
const pageSize = ref(10)
const total = ref(0)
const uploading = ref(false)

onMounted(() => fetchList())

async function fetchList() {
  loading.value = true
  try {
    const res = await getResumeList({ pageNum: pageNum.value, pageSize: pageSize.value })
    if (res.code === 200) {
      list.value = res.data.records || []
      total.value = res.data.total || 0
    }
  } finally {
    loading.value = false
  }
}

async function handleUpload(file) {
  uploading.value = true
  try {
    const res = await uploadResume(file)
    if (res.code === 200) {
      ElMessage.success('上传成功，正在解析')
      fetchList()
    }
  } finally {
    uploading.value = false
  }
  return false // 阻止默认上传
}

async function handleDelete(id) {
  await ElMessageBox.confirm('确定删除该简历吗？', '提示')
  const res = await deleteResume(id)
  if (res.code === 200) {
    ElMessage.success('删除成功')
    fetchList()
  }
}

function parseText(status) {
  return { 0: '待解析', 1: '解析中', 2: '已完成', 3: '失败' }[status] || '未知'
}

function parseClass(status) {
  if (status === 1) return 'is-active'
  if (status === 3) return 'is-error'
  return ''
}

function scoreColor(score) {
  if (score >= 80) return 'var(--accent)'
  if (score >= 60) return 'var(--warn)'
  return 'var(--danger)'
}
</script>

<style scoped>
.resume-list {
  max-width: 1280px;
  margin: 0 auto;
}

.table-panel {
  padding: 0;
  overflow: hidden;
}

.file-type {
  font-size: 12px;
  color: var(--muted);
}

.no-score {
  color: var(--muted);
}
</style>
