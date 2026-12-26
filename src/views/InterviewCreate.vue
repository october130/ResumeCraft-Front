<template>
  <div class="interview-create">
    <div class="page-head">
      <div>
        <h2>创建面试</h2>
        <p class="page-sub">选择技能方向、难度和题量，然后开始作答。</p>
      </div>
    </div>

    <div class="create-layout">
      <div class="panel form-panel">
        <!-- 技能方向选择 -->
        <div class="form-section">
          <label class="section-title">技能方向</label>
          <div class="skill-grid">
            <div
              v-for="skill in skillOptions"
              :key="skill.value"
              class="skill-card"
              :class="{ active: form.skillId === skill.value }"
              @click="form.skillId = skill.value"
            >
              <div class="skill-icon">
                <el-icon :size="18"><component :is="skill.icon" /></el-icon>
              </div>
              <div class="skill-info">
                <span class="skill-name">{{ skill.label }}</span>
                <span class="skill-desc">{{ skill.desc }}</span>
              </div>
              <el-icon v-if="form.skillId === skill.value" class="skill-check"><Check /></el-icon>
            </div>
          </div>
        </div>

        <!-- 难度选择 -->
        <div class="form-section">
          <label class="section-title">难度级别</label>
          <div class="difficulty-grid">
            <div
              v-for="diff in difficultyOptions"
              :key="diff.value"
              class="difficulty-card"
              :class="{ active: form.difficulty === diff.value }"
              @click="form.difficulty = diff.value"
            >
              <div class="diff-head">
                <span class="diff-name">{{ diff.label }}</span>
                <div class="diff-level" aria-hidden="true">
                  <span
                    v-for="i in 3"
                    :key="i"
                    class="level-bar"
                    :class="{ on: i <= diff.stars }"
                  ></span>
                </div>
              </div>
              <p class="diff-desc">{{ diff.desc }}</p>
            </div>
          </div>
        </div>

        <!-- 题目数量 -->
        <div class="form-section">
          <label class="section-title">题目数量</label>
          <div class="question-count">
            <el-slider
              v-model="form.questionCount"
              :min="3"
              :max="10"
              :step="1"
              :marks="marks"
              show-input
            />
            <p class="count-hint">建议 {{ form.difficulty === 'junior' ? '3-5' : form.difficulty === 'mid' ? '5-8' : '8-10' }} 题</p>
          </div>
        </div>

        <!-- 关联简历 -->
        <div class="form-section">
          <label class="section-title">关联简历 <span class="optional">选填</span></label>
          <el-select
            v-model="form.resumeId"
            placeholder="选择要关联的简历"
            clearable
            style="width: 100%"
            size="large"
          >
            <el-option
              v-for="r in resumeList"
              :key="r.resumeId"
              :label="r.fileName"
              :value="r.resumeId"
            >
              <div class="resume-option">
                <el-icon><Document /></el-icon>
                <span>{{ r.fileName }}</span>
                <span class="resume-type">{{ r.fileType?.toUpperCase() }}</span>
              </div>
            </el-option>
          </el-select>
          <p class="resume-hint">关联后，出题会参考你的简历内容。</p>
        </div>

        <!-- 提交按钮 -->
        <div class="form-actions">
          <el-button type="primary" size="large" :loading="submitting" @click="handleCreate" class="submit-btn">
            <el-icon><VideoPlay /></el-icon>
            开始面试
          </el-button>
        </div>
      </div>

      <!-- 右侧说明 -->
      <div class="side-col">
        <div class="panel">
          <h3 class="section-title">面试流程</h3>
          <ol class="flow-steps">
            <li class="flow-step">
              <span class="step-num">1</span>
              <div class="step-content">
                <h4>配置面试</h4>
                <p>选择技能方向、难度和题量</p>
              </div>
            </li>
            <li class="flow-step">
              <span class="step-num">2</span>
              <div class="step-content">
                <h4>生成题目</h4>
                <p>按方向匹配岗位资料与题库出题</p>
              </div>
            </li>
            <li class="flow-step">
              <span class="step-num">3</span>
              <div class="step-content">
                <h4>逐题作答</h4>
                <p>在线回答每道题目</p>
              </div>
            </li>
            <li class="flow-step">
              <span class="step-num">4</span>
              <div class="step-content">
                <h4>查看报告</h4>
                <p>答完后生成逐题评估报告</p>
              </div>
            </li>
          </ol>
        </div>

        <div class="panel tips-panel">
          <h3 class="section-title">注意事项</h3>
          <ul class="tips-list">
            <li>面试过程中请勿关闭页面</li>
            <li>每题限时 10 分钟，超时自动提交</li>
            <li>答案提交后不可修改</li>
            <li>评估报告需等待 1-2 分钟</li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, h } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElLoading } from 'element-plus'
import { createSession } from '../api/interview'
import { getResumeList } from '../api/resume'

const router = useRouter()
const form = ref({ skillId: 'java-backend', difficulty: 'junior', questionCount: 5, resumeId: null })
const submitting = ref(false)
const resumeList = ref([])

const skillOptions = [
  { value: 'java-backend', label: 'Java 后端', desc: 'Spring Boot、微服务等', icon: 'Monitor' },
  { value: 'frontend', label: '前端开发', desc: 'Vue、React、CSS 等', icon: 'Picture' },
  { value: 'python', label: 'Python', desc: 'Django、数据分析等', icon: 'Cpu' },
  { value: 'go', label: 'Go 开发', desc: 'Gin、并发编程等', icon: 'Connection' },
  { value: 'algorithm', label: '数据结构与算法', desc: 'LeetCode 风格', icon: 'Histogram' }
]

const difficultyOptions = [
  { value: 'junior', label: '初级', desc: '适合应届生和实习生', stars: 1 },
  { value: 'mid', label: '中级', desc: '适合 1-3 年经验', stars: 2 },
  { value: 'senior', label: '高级', desc: '适合 3 年以上经验', stars: 3 }
]

const marks = {
  3: '3题',
  5: '5题',
  8: '8题',
  10: '10题'
}

onMounted(async () => {
  try {
    const r = await getResumeList({ pageNum: 1, pageSize: 999 })
    if (r.code === 200) resumeList.value = r.data.records || []
  } catch {}
})

let loadingInstance = null
let loadingTimer = null

function openLoadingOverlay() {
  if (loadingInstance) return
  loadingInstance = ElLoading.service({
    fullscreen: true,
    lock: true,
    customClass: 'ai-gen-loading-mask',
    background: 'rgba(232, 235, 240, 0.82)',
    text: h('div', { class: 'ai-gen-loading-content' }, [
      h('p', { class: 'ai-gen-loading-title' }, 'AI 正在出题，请稍候…'),
      h('p', { class: 'ai-gen-loading-hint' }, '题目生成可能需要十几秒，请勿关闭页面')
    ])
  })
}

function closeLoadingOverlay() {
  if (loadingTimer) {
    clearTimeout(loadingTimer)
    loadingTimer = null
  }
  if (loadingInstance) {
    loadingInstance.close()
    loadingInstance = null
  }
}

onBeforeUnmount(closeLoadingOverlay)

async function handleCreate() {
  if (submitting.value) return
  if (!form.value.skillId || !form.value.difficulty) {
    ElMessage.warning('请选择技能方向和难度')
    return
  }
  submitting.value = true
  // 延迟显示全屏遮罩，避免快速响应时一闪而过
  loadingTimer = setTimeout(() => {
    loadingTimer = null
    openLoadingOverlay()
  }, 180)
  try {
    const res = await createSession(form.value)
    if (res.code === 200) {
      localStorage.setItem(`session_${res.data.sessionId}`, JSON.stringify(res.data))
      ElMessage.success('面试创建成功')
      closeLoadingOverlay()
      router.push(`/interview/session/${res.data.sessionId}`)
    }
  } catch {
    // 错误提示已由请求拦截器统一弹出
  } finally {
    closeLoadingOverlay()
    submitting.value = false
  }
}
</script>

<style scoped>
.interview-create {
  max-width: 1160px;
  margin: 0 auto;
}

.create-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: 20px;
  align-items: start;
}

.form-panel {
  padding: 28px;
}

.form-section {
  padding-bottom: 24px;
  margin-bottom: 24px;
  border-bottom: 1px solid var(--line);
}

.form-section:last-of-type {
  border-bottom: none;
  margin-bottom: 0;
}

.optional {
  margin-left: 6px;
  font-size: 12px;
  font-weight: 400;
  color: var(--muted);
}

/* 技能方向 */
.skill-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.skill-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.skill-card:hover {
  border-color: var(--line-strong);
  background: var(--surface-2);
}

.skill-card.active {
  border-color: var(--accent);
  background: var(--accent-soft);
}

.skill-icon {
  width: 34px;
  height: 34px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--line);
  background: var(--surface);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--ink-2);
  flex-shrink: 0;
}

.skill-card.active .skill-icon {
  border-color: var(--accent-line);
  color: var(--accent);
}

.skill-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
  min-width: 0;
}

.skill-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--ink);
}

.skill-desc {
  font-size: 12px;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.skill-check {
  color: var(--accent);
  font-size: 14px;
}

/* 难度 */
.difficulty-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}

.difficulty-card {
  padding: 14px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.difficulty-card:hover {
  border-color: var(--line-strong);
  background: var(--surface-2);
}

.difficulty-card.active {
  border-color: var(--accent);
  background: var(--accent-soft);
}

.diff-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}

.diff-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--ink);
}

.diff-level {
  display: flex;
  gap: 3px;
}

.level-bar {
  width: 10px;
  height: 3px;
  background: var(--line-strong);
  border-radius: 1px;
}

.difficulty-card.active .level-bar.on {
  background: var(--accent);
}

.diff-desc {
  margin: 0;
  font-size: 12px;
  color: var(--muted);
  line-height: 1.5;
}

/* 题目数量 */
.question-count {
  padding: 4px 8px 0;
}

.count-hint {
  margin: 14px 0 0;
  font-size: 12px;
  color: var(--muted);
}

/* 简历选择 */
.resume-option {
  display: flex;
  align-items: center;
  gap: 8px;
}

.resume-type {
  margin-left: auto;
  font-size: 12px;
  color: var(--muted);
}

.resume-hint {
  margin: 8px 0 0;
  font-size: 12px;
  color: var(--muted);
}

/* 提交 */
.form-actions {
  margin-top: 24px;
  display: flex;
  justify-content: flex-end;
}

.submit-btn {
  min-width: 160px;
  height: 42px;
}

/* 右侧 */
.side-col {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.flow-steps {
  list-style: none;
  padding: 0;
  margin: 0;
}

.flow-step {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  padding: 12px 0;
  border-bottom: 1px solid var(--line);
}

.flow-step:first-child {
  padding-top: 0;
}

.flow-step:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.step-num {
  width: 20px;
  height: 20px;
  border: 1px solid var(--line-strong);
  border-radius: 50%;
  color: var(--muted);
  font-size: 12px;
  font-weight: 400;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 1px;
  font-variant-numeric: tabular-nums;
}

.step-content h4 {
  margin: 0 0 2px;
  font-size: 13px;
  font-weight: 600;
  color: var(--ink);
}

.step-content p {
  margin: 0;
  font-size: 12px;
  color: var(--muted);
  line-height: 1.5;
}

.tips-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.tips-list li {
  font-size: 13px;
  color: var(--ink-2);
  line-height: 1.6;
  padding: 8px 0 8px 14px;
  border-bottom: 1px solid var(--line);
  position: relative;
}

.tips-list li:first-child {
  padding-top: 0;
}

.tips-list li:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.tips-list li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 16px;
  width: 5px;
  height: 1px;
  background: var(--muted);
}

.tips-list li:first-child::before {
  top: 8px;
}

@media (max-width: 900px) {
  .create-layout {
    grid-template-columns: 1fr;
  }
  .skill-grid {
    grid-template-columns: 1fr;
  }
}
</style>
