<template>
  <div class="knowledge-base">
    <div class="page-head">
      <div>
        <h2>知识库</h2>
        <p class="page-sub">岗位说明与面试题库，用于出题和评估时参考。</p>
      </div>
    </div>

    <!-- 概览 -->
    <div class="stats-strip">
      <div class="stat-cell">
        <div class="stat-label">资料总数</div>
        <div class="stat-num">{{ docs.length }}</div>
      </div>
      <div class="stat-cell">
        <div class="stat-label">岗位说明</div>
        <div class="stat-num">{{ jdDocs.length }}</div>
      </div>
      <div class="stat-cell">
        <div class="stat-label">面试题库</div>
        <div class="stat-num">{{ questionDocs.length }}</div>
      </div>
      <div class="stat-cell">
        <div class="stat-label">总字符数</div>
        <div class="stat-num">{{ totalChars }}</div>
      </div>
    </div>

    <!-- 使用方式 -->
    <div class="panel flow-panel">
      <h3 class="section-title">使用方式</h3>
      <div class="flow-diagram">
        <div class="flow-node" v-for="(step, idx) in flowSteps" :key="idx">
          <div class="flow-node-head">
            <el-icon :size="16"><component :is="step.icon" /></el-icon>
            <h4>{{ step.title }}</h4>
          </div>
          <p>{{ step.desc }}</p>
        </div>
      </div>
    </div>

    <div class="kb-grid">
      <!-- 资料目录 -->
      <div class="panel docs-panel">
        <div class="panel-head">
          <h3 class="section-title">资料目录</h3>
          <div class="doc-tabs">
            <span
              class="doc-tab"
              :class="{ active: activeTab === 'jd' }"
              @click="activeTab = 'jd'"
            >岗位说明（{{ jdDocs.length }}）</span>
            <span
              class="doc-tab"
              :class="{ active: activeTab === 'questions' }"
              @click="activeTab = 'questions'"
            >面试题库（{{ questionDocs.length }}）</span>
          </div>
        </div>

        <div class="doc-list" v-loading="loading">
          <div v-if="!loading && filteredDocs.length === 0" class="empty-text">暂无资料</div>
          <div
            v-for="doc in filteredDocs"
            :key="doc.id"
            class="doc-item"
            @click="viewDoc(doc)"
          >
            <el-icon class="doc-item-icon" :size="16">
              <component :is="doc.type === 'jd' ? 'Document' : 'Notebook'" />
            </el-icon>
            <div class="doc-item-info">
              <div class="doc-item-name">{{ doc.name }}</div>
              <div class="doc-item-meta">
                <span>{{ doc.type === 'jd' ? '岗位说明' : '面试题库' }}</span>
                <span v-if="doc.skill">· {{ skillLabel(doc.skill) }}</span>
                <span v-if="doc.difficulty">· {{ diffLabel(doc.difficulty) }}</span>
                <span>· {{ doc.charCount }} 字符</span>
              </div>
            </div>
            <el-icon class="doc-item-arrow" :size="12"><ArrowRight /></el-icon>
          </div>
        </div>
      </div>

      <!-- 查找资料 -->
      <div class="panel search-panel">
        <h3 class="section-title">查找资料</h3>

        <div class="search-form">
          <label class="search-label">技能方向</label>
          <el-select v-model="searchSkill" placeholder="选择技能方向" style="width: 100%">
            <el-option label="Java 后端" value="java-backend" />
            <el-option label="前端开发" value="frontend" />
            <el-option label="Python" value="python" />
          </el-select>
        </div>

        <div class="search-form">
          <label class="search-label">资料类型</label>
          <el-radio-group v-model="searchType">
            <el-radio-button value="jd">岗位说明</el-radio-button>
            <el-radio-button value="questions">面试题库</el-radio-button>
          </el-radio-group>
        </div>

        <el-button
          type="primary"
          class="search-btn"
          :loading="searching"
          @click="handleSearch"
        >
          <el-icon><Search /></el-icon>
          查找
        </el-button>

        <div class="search-results" v-if="searchResults.length">
          <div class="results-header">匹配结果（{{ searchResults.length }} 条）</div>
          <div
            v-for="(result, idx) in searchResults"
            :key="idx"
            class="result-item"
          >
            <div class="result-header">
              <span class="result-rank">{{ idx + 1 }}</span>
              <span class="result-score">匹配度 {{ (result.score * 100).toFixed(1) }}%</span>
            </div>
            <div class="result-content">{{ result.content }}</div>
          </div>
        </div>

        <div class="empty-text" v-else-if="searched">没有找到相关资料</div>
      </div>
    </div>

    <!-- 文档详情弹窗 -->
    <el-dialog
      v-model="docDialogVisible"
      :title="currentDoc?.name"
      width="680px"
      destroy-on-close
    >
      <div class="doc-dialog-meta" v-if="currentDoc">
        <span>{{ currentDoc.type === 'jd' ? '岗位说明' : '面试题库' }}</span>
        <span v-if="currentDoc.skill">· {{ skillLabel(currentDoc.skill) }}</span>
        <span v-if="currentDoc.difficulty">· {{ diffLabel(currentDoc.difficulty) }}</span>
      </div>
      <div class="doc-dialog-content" v-loading="docLoading">
        <pre>{{ docContent }}</pre>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getKnowledgeBaseList, getKnowledgeDoc, searchKnowledgeBase } from '../api/knowledge'

const loading = ref(false)
const docs = ref([])
const activeTab = ref('jd')
const docDialogVisible = ref(false)
const currentDoc = ref(null)
const docContent = ref('')
const docLoading = ref(false)

const searchSkill = ref('java-backend')
const searchType = ref('jd')
const searching = ref(false)
const searchResults = ref([])
const searched = ref(false)

const jdDocs = computed(() => docs.value.filter(d => d.type === 'jd'))
const questionDocs = computed(() => docs.value.filter(d => d.type === 'questions'))
const filteredDocs = computed(() => activeTab.value === 'jd' ? jdDocs.value : questionDocs.value)
const totalChars = computed(() => {
  const total = docs.value.reduce((sum, d) => sum + (d.charCount || 0), 0)
  return total > 1000 ? (total / 1000).toFixed(1) + 'k' : total
})

const flowSteps = [
  { title: '资料整理', desc: '按岗位方向整理岗位说明与面试题库', icon: 'Upload' },
  { title: '匹配资料', desc: '按技能方向找到岗位说明和题目', icon: 'Search' },
  { title: '生成题目', desc: '创建面试时参考匹配到的资料出题', icon: 'EditPen' },
  { title: '评估参考', desc: '简历评分与面试反馈参考岗位要求', icon: 'DocumentChecked' }
]

onMounted(async () => {
  loading.value = true
  try {
    const res = await getKnowledgeBaseList()
    if (res.code === 200) docs.value = res.data || []
  } finally { loading.value = false }
})

async function viewDoc(doc) {
  currentDoc.value = doc
  docDialogVisible.value = true
  docLoading.value = true
  try {
    const res = await getKnowledgeDoc(doc.id)
    if (res.code === 200) docContent.value = res.data.content || ''
  } finally { docLoading.value = false }
}

async function handleSearch() {
  searching.value = true
  searched.value = false
  searchResults.value = []
  try {
    const res = await searchKnowledgeBase({
      skillId: searchSkill.value,
      type: searchType.value,
      topK: 3
    })
    if (res.code === 200) {
      searchResults.value = res.data || []
    }
  } finally {
    searching.value = false
    searched.value = true
  }
}

function skillLabel(id) {
  return { 'java-backend': 'Java 后端', frontend: '前端开发', python: 'Python' }[id] || id
}
function diffLabel(d) {
  return { junior: '初级', mid: '中级', senior: '高级' }[d] || d
}
</script>

<style scoped>
.knowledge-base {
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

.flow-panel {
  margin-bottom: 20px;
}

.flow-diagram {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
}

.flow-node {
  padding: 0 20px;
  border-right: 1px solid var(--line);
}

.flow-node:first-child { padding-left: 0; }
.flow-node:last-child { border-right: none; padding-right: 0; }

.flow-node-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
  color: var(--accent);
}

.flow-node-head h4 {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--ink);
}

.flow-node p {
  margin: 0;
  font-size: 12px;
  color: var(--muted);
  line-height: 1.6;
}

.kb-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
  gap: 20px;
  align-items: start;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.panel-head .section-title {
  margin-bottom: 0;
}

.doc-tabs {
  display: flex;
  gap: 16px;
}

.doc-tab {
  font-size: 13px;
  color: var(--muted);
  cursor: pointer;
  padding-bottom: 2px;
  border-bottom: 1px solid transparent;
  transition: color 0.15s ease, border-color 0.15s ease;
}

.doc-tab:hover {
  color: var(--ink);
}

.doc-tab.active {
  color: var(--ink);
  font-weight: 600;
  border-bottom-color: var(--accent);
}

.doc-list {
  min-height: 200px;
}

.doc-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 4px;
  border-bottom: 1px solid var(--line);
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.doc-item:last-child {
  border-bottom: none;
}

.doc-item:hover {
  background: var(--surface-2);
}

.doc-item-icon {
  color: var(--muted);
  flex-shrink: 0;
}

.doc-item-info {
  flex: 1;
  min-width: 0;
}

.doc-item-name {
  font-size: 13px;
  font-weight: 400;
  color: var(--ink);
  margin-bottom: 2px;
}

.doc-item-meta {
  font-size: 12px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.doc-item-meta span + span {
  margin-left: 4px;
}

.doc-item-arrow {
  color: var(--muted);
  flex-shrink: 0;
}

.search-form {
  margin-bottom: 14px;
}

.search-label {
  display: block;
  font-size: 12px;
  color: var(--muted);
  margin-bottom: 6px;
}

.search-btn {
  width: 100%;
  margin-top: 4px;
}

.search-results {
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid var(--line);
}

.results-header {
  margin-bottom: 8px;
  font-size: 12px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.result-item {
  padding: 12px 0;
  border-bottom: 1px solid var(--line);
}

.result-item:last-child {
  border-bottom: none;
}

.result-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.result-rank {
  font-size: 12px;
  font-weight: 600;
  color: var(--ink-2);
  font-variant-numeric: tabular-nums;
}

.result-score {
  font-size: 12px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.result-content {
  font-size: 12px;
  color: var(--ink-2);
  line-height: 1.7;
  max-height: 120px;
  overflow-y: auto;
  white-space: pre-wrap;
  word-break: break-all;
}

.doc-dialog-meta {
  display: flex;
  gap: 6px;
  font-size: 12px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
  margin-bottom: 14px;
}

.doc-dialog-content {
  max-height: 480px;
  overflow-y: auto;
  background: var(--surface-2);
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  padding: 16px;
}

.doc-dialog-content pre {
  margin: 0;
  white-space: pre-wrap;
  word-break: break-all;
  font-size: 13px;
  line-height: 1.7;
  color: var(--ink-2);
  font-family: inherit;
}

@media (max-width: 960px) {
  .kb-grid {
    grid-template-columns: 1fr;
  }
  .flow-diagram {
    grid-template-columns: repeat(2, 1fr);
    row-gap: 20px;
  }
  .flow-node:nth-child(2) {
    border-right: none;
  }
  .flow-node:nth-child(3) {
    padding-left: 0;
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
</style>
