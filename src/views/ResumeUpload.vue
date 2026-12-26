<template>
  <div class="resume-upload">
    <div class="page-head">
      <div>
        <h2>上传简历</h2>
        <p class="page-sub">支持 PDF、DOCX 格式，单个文件不超过 10MB</p>
      </div>
    </div>

    <div class="panel upload-panel">
      <el-upload
        drag
        :show-file-list="false"
        :before-upload="handleUpload"
        accept=".pdf,.docx"
        class="upload-area"
      >
        <el-icon :size="28" class="upload-icon"><Upload /></el-icon>
        <div class="upload-text">将简历拖到此处，或 <em>点击选择文件</em></div>
      </el-upload>
    </div>

    <div class="panel records-panel">
      <h3 class="section-title">上传记录</h3>
      <el-table :data="recentUploads" v-loading="loading" stripe v-if="recentUploads.length">
        <el-table-column prop="fileName" label="文件名" min-width="200" />
        <el-table-column label="类型" width="90">
          <template #default="{ row }">
            <span class="file-type">{{ row.fileType?.toUpperCase() }}</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <span class="state" :class="parseClass(row.parseStatus)">{{ parseText(row.parseStatus) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="评分" width="80">
          <template #default="{ row }">
            <span v-if="row.latestScore" :style="{ color: scoreColor(row.latestScore), fontWeight: 600, fontVariantNumeric: 'tabular-nums' }">{{ row.latestScore }}</span>
            <span v-else class="no-score">-</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100">
          <template #default="{ row }">
            <el-button text type="primary" @click="$router.push(`/resume/${row.resumeId}`)">查看</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div v-else class="empty-text">还没有上传过简历</div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { uploadResume, getResumeList } from '../api/resume'

const router = useRouter()
const loading = ref(false)
const recentUploads = ref([])

onMounted(async () => {
  loading.value = true
  try {
    const res = await getResumeList({ pageNum: 1, pageSize: 10 })
    if (res.code === 200) recentUploads.value = res.data.records || []
  } finally { loading.value = false }
})

async function handleUpload(file) {
  try {
    const res = await uploadResume(file)
    if (res.code === 200) {
      ElMessage.success('上传成功，正在解析')
      router.push(`/resume/${res.data.resumeId}`)
    }
  } catch {}
  return false
}

function parseText(s) { return { 0: '待解析', 1: '解析中', 2: '已完成', 3: '失败' }[s] || '未知' }
function parseClass(s) { return s === 1 ? 'is-active' : s === 3 ? 'is-error' : '' }
function scoreColor(s) { return s >= 80 ? 'var(--accent)' : s >= 60 ? 'var(--warn)' : 'var(--danger)' }
</script>

<style scoped>
.resume-upload {
  max-width: 1000px;
  margin: 0 auto;
}

.upload-panel {
  padding: 0;
  margin-bottom: 20px;
}

.upload-area {
  display: block;
}

:deep(.upload-area .el-upload) {
  display: block;
}

:deep(.upload-area .el-upload-dragger) {
  width: 100%;
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius);
  background: var(--surface);
  padding: 48px 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

:deep(.upload-area .el-upload-dragger:hover) {
  border-color: var(--accent);
  background: var(--accent-soft);
}

.upload-icon {
  color: var(--muted);
}

.upload-text {
  font-size: 13px;
  color: var(--ink-2);
}

.upload-text em {
  color: var(--accent);
  font-style: normal;
  font-weight: 600;
}

.file-type {
  font-size: 12px;
  color: var(--muted);
}

.no-score {
  color: var(--muted);
}
</style>
