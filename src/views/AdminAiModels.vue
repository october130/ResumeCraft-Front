<template>
  <div class="admin-ai">
    <div class="page-head">
      <div>
        <h2>系统管理 / AI 模型配置</h2>
        <p class="page-sub">管理系统内 AI 服务商接入与模型参数，仅管理员可操作</p>
      </div>
      <el-button :loading="providerLoading || modelLoading" @click="refreshAll">
        <el-icon><Refresh /></el-icon> 刷新
      </el-button>
    </div>

    <!-- 服务商 -->
    <div class="panel section-panel">
      <div class="panel-head">
        <div>
          <h3 class="section-title">服务商</h3>
          <p class="panel-desc">OpenAI 兼容接口的服务商接入信息，API Key 仅展示脱敏结果</p>
        </div>
        <el-button type="primary" @click="openProviderDialog()">
          <el-icon><Plus /></el-icon> 新增服务商
        </el-button>
      </div>

      <el-table :data="providers" v-loading="providerLoading" stripe style="width: 100%">
        <el-table-column label="服务商" min-width="150">
          <template #default="{ row }">
            <div class="cell-main">{{ row.providerName }}</div>
            <div class="cell-sub">{{ row.providerCode }} · {{ row.protocol || 'OPENAI' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="Base URL" min-width="200">
          <template #default="{ row }">
            <span class="mono">{{ row.baseUrl }}</span>
          </template>
        </el-table-column>
        <el-table-column label="API Key" min-width="130">
          <template #default="{ row }">
            <span v-if="row.apiKeyMasked" class="mono">{{ row.apiKeyMasked }}</span>
            <el-tag v-else-if="row.hasApiKey" type="success" size="small">已配置</el-tag>
            <el-tag v-else type="info" size="small">未配置</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="84">
          <template #default="{ row }">
            <el-tag :type="row.enabled === 1 ? 'success' : 'info'" size="small">
              {{ row.enabled === 1 ? '已启用' : '已停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="最近测试" min-width="130">
          <template #default="{ row }">
            <template v-if="row.lastTestTime">
              <el-tooltip
                :disabled="!row.lastTestError"
                :content="row.lastTestError"
                placement="top"
              >
                <el-tag :type="row.lastTestSuccess === 1 ? 'success' : 'danger'" size="small">
                  {{ row.lastTestSuccess === 1 ? '成功' : '失败' }}
                </el-tag>
              </el-tooltip>
              <div class="cell-sub">{{ formatTime(row.lastTestTime) }}</div>
            </template>
            <span v-else class="cell-sub">未测试</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="240">
          <template #default="{ row }">
            <el-button
              text
              type="primary"
              :loading="providerTestingId === row.id"
              @click="handleTestProvider(row)"
            >测试</el-button>
            <el-button text type="primary" @click="openProviderDialog(row)">编辑</el-button>
            <el-button text type="danger" @click="handleDeleteProvider(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 模型 -->
    <div class="panel section-panel">
      <div class="panel-head">
        <div>
          <h3 class="section-title">模型</h3>
          <p class="panel-desc">模型参数、能力标签与全局默认模型配置</p>
        </div>
        <div class="panel-actions">
          <el-select
            v-model="filterProviderId"
            placeholder="全部服务商"
            clearable
            style="width: 200px"
            @change="fetchModels"
          >
            <el-option
              v-for="p in providers"
              :key="p.id"
              :label="p.providerName"
              :value="p.id"
            />
          </el-select>
          <el-button type="primary" @click="openModelDialog()">
            <el-icon><Plus /></el-icon> 新增模型
          </el-button>
        </div>
      </div>

      <el-table :data="models" v-loading="modelLoading" stripe style="width: 100%">
        <el-table-column label="模型" min-width="190">
          <template #default="{ row }">
            <div class="model-name-line">
              <span class="cell-main mono">{{ row.modelName }}</span>
              <el-tag v-if="row.isDefault === 1" type="success" size="small">默认</el-tag>
            </div>
            <div class="cell-sub">{{ row.displayName || '-' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="服务商" min-width="100">
          <template #default="{ row }">
            <div class="cell-main">{{ row.providerName }}</div>
            <div class="cell-sub">排序 {{ row.sort ?? 0 }}</div>
          </template>
        </el-table-column>
        <el-table-column label="能力" min-width="170">
          <template #default="{ row }">
            <div class="tag-list">
              <el-tag v-if="row.supportsStream === 1" size="small">流式</el-tag>
              <el-tag v-if="row.supportsTool === 1" size="small">工具调用</el-tag>
              <el-tag v-if="row.supportsVision === 1" size="small">视觉</el-tag>
              <span
                v-if="row.supportsStream !== 1 && row.supportsTool !== 1 && row.supportsVision !== 1"
                class="cell-sub"
              >无</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="参数" min-width="170">
          <template #default="{ row }">
            <span class="cell-sub">
              temp {{ row.temperature ?? '-' }} · topP {{ row.topP ?? '-' }} · max {{ row.maxTokens ?? '-' }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="84">
          <template #default="{ row }">
            <el-tag :type="row.enabled === 1 ? 'success' : 'info'" size="small">
              {{ row.enabled === 1 ? '已启用' : '已停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="350">
          <template #default="{ row }">
            <el-button
              text
              type="primary"
              :loading="modelTestingId === row.id"
              @click="handleTestModel(row)"
            >测试</el-button>
            <el-button
              text
              type="primary"
              :disabled="row.isDefault === 1"
              :loading="defaultingId === row.id"
              @click="handleSetDefault(row)"
            >设为默认</el-button>
            <el-button text type="primary" @click="openModelDialog(row)">编辑</el-button>
            <el-button text type="danger" @click="handleDeleteModel(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 服务商新增/编辑 -->
    <el-dialog
      v-model="providerDialogVisible"
      :title="providerDialogMode === 'edit' ? '编辑服务商' : '新增服务商'"
      width="520px"
      destroy-on-close
    >
      <el-form
        ref="providerFormRef"
        :model="providerForm"
        :rules="providerRules"
        label-width="96px"
      >
        <el-form-item label="编码" prop="providerCode">
          <el-input
            v-model="providerForm.providerCode"
            placeholder="小写字母、数字、_ 或 -，长度 2-32"
            :disabled="providerDialogMode === 'edit'"
          />
        </el-form-item>
        <el-form-item label="名称" prop="providerName">
          <el-input v-model="providerForm.providerName" placeholder="如 DeepSeek" />
        </el-form-item>
        <el-form-item label="Base URL" prop="baseUrl">
          <el-input v-model="providerForm.baseUrl" placeholder="https://api.deepseek.com/v1" />
          <div class="form-hint">OpenAI 兼容接口地址，建议以 /v1 结尾</div>
        </el-form-item>
        <el-form-item label="API Key" prop="apiKey">
          <el-input
            v-model="providerForm.apiKey"
            type="password"
            show-password
            autocomplete="new-password"
            :placeholder="providerDialogMode === 'edit' ? '留空表示不修改' : '请输入 API Key'"
          />
        </el-form-item>
        <el-form-item label="启用" prop="enabled">
          <el-switch v-model="providerForm.enabled" :active-value="1" :inactive-value="0" />
        </el-form-item>
        <el-form-item label="排序" prop="sort">
          <el-input-number v-model="providerForm.sort" :min="0" :max="9999" controls-position="right" />
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="providerForm.remark" type="textarea" :rows="2" placeholder="选填" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="providerDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="providerSaving" @click="submitProvider">保存</el-button>
      </template>
    </el-dialog>

    <!-- 模型新增/编辑 -->
    <el-dialog
      v-model="modelDialogVisible"
      :title="modelDialogMode === 'edit' ? '编辑模型' : '新增模型'"
      width="560px"
      destroy-on-close
    >
      <el-form
        ref="modelFormRef"
        :model="modelForm"
        :rules="modelRules"
        label-width="96px"
      >
        <el-form-item label="服务商" prop="providerId">
          <el-select
            v-model="modelForm.providerId"
            placeholder="请选择服务商"
            :disabled="modelDialogMode === 'edit'"
            style="width: 100%"
          >
            <el-option
              v-for="p in providers"
              :key="p.id"
              :label="`${p.providerName}（${p.providerCode}）`"
              :value="p.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="模型名称" prop="modelName">
          <el-input v-model="modelForm.modelName" placeholder="如 deepseek-chat" />
        </el-form-item>
        <el-form-item label="显示名称" prop="displayName">
          <el-input v-model="modelForm.displayName" placeholder="选填，如 DeepSeek Chat" />
        </el-form-item>
        <el-form-item label="Temperature" prop="temperature">
          <el-input-number
            v-model="modelForm.temperature"
            :min="0"
            :max="2"
            :step="0.1"
            :precision="2"
            controls-position="right"
          />
          <span class="form-inline-hint">0 - 2</span>
        </el-form-item>
        <el-form-item label="Max Tokens" prop="maxTokens">
          <el-input-number
            v-model="modelForm.maxTokens"
            :min="1"
            :max="32768"
            :step="256"
            controls-position="right"
          />
          <span class="form-inline-hint">1 - 32768</span>
        </el-form-item>
        <el-form-item label="Top P" prop="topP">
          <el-input-number
            v-model="modelForm.topP"
            :min="0"
            :max="1"
            :step="0.05"
            :precision="2"
            controls-position="right"
          />
          <span class="form-inline-hint">0 - 1</span>
        </el-form-item>
        <el-form-item label="能力">
          <div class="switch-row">
            <span class="switch-item">
              <el-switch v-model="modelForm.supportsStream" :active-value="1" :inactive-value="0" />
              <span>流式输出</span>
            </span>
            <span class="switch-item">
              <el-switch v-model="modelForm.supportsTool" :active-value="1" :inactive-value="0" />
              <span>工具调用</span>
            </span>
            <span class="switch-item">
              <el-switch v-model="modelForm.supportsVision" :active-value="1" :inactive-value="0" />
              <span>视觉</span>
            </span>
          </div>
        </el-form-item>
        <el-form-item label="启用" prop="enabled">
          <el-switch v-model="modelForm.enabled" :active-value="1" :inactive-value="0" />
        </el-form-item>
        <el-form-item label="排序" prop="sort">
          <el-input-number v-model="modelForm.sort" :min="0" :max="9999" controls-position="right" />
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="modelForm.remark" type="textarea" :rows="2" placeholder="选填" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="modelDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="modelSaving" @click="submitModel">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  getAiProviders,
  createAiProvider,
  updateAiProvider,
  deleteAiProvider,
  testAiProvider,
  getAiModels,
  createAiModel,
  updateAiModel,
  deleteAiModel,
  setDefaultAiModel,
  testAiModel
} from '../api/adminAi'

// ---------- 列表 ----------
const providers = ref([])
const models = ref([])
const providerLoading = ref(false)
const modelLoading = ref(false)
const filterProviderId = ref(null)

const providerTestingId = ref(null)
const modelTestingId = ref(null)
const defaultingId = ref(null)

onMounted(() => {
  fetchProviders()
  fetchModels()
})

function refreshAll() {
  fetchProviders()
  fetchModels()
}

async function fetchProviders() {
  providerLoading.value = true
  try {
    const res = await getAiProviders()
    if (res.code === 200) providers.value = res.data || []
  } catch (e) {
    // 响应拦截器已提示错误
  } finally {
    providerLoading.value = false
  }
}

async function fetchModels() {
  modelLoading.value = true
  try {
    const res = await getAiModels(filterProviderId.value)
    if (res.code === 200) models.value = res.data || []
  } catch (e) {
    // 响应拦截器已提示错误
  } finally {
    modelLoading.value = false
  }
}

function formatTime(value) {
  if (!value) return '-'
  return String(value).replace('T', ' ').slice(0, 19)
}

// ---------- 服务商操作 ----------
const providerDialogVisible = ref(false)
const providerDialogMode = ref('create')
const providerSaving = ref(false)
const providerFormRef = ref(null)
const providerForm = reactive({
  id: null,
  providerCode: '',
  providerName: '',
  baseUrl: '',
  apiKey: '',
  enabled: 1,
  sort: 0,
  remark: ''
})

const providerRules = {
  providerCode: [
    { required: true, message: '请输入服务商编码', trigger: 'blur' },
    {
      pattern: /^[a-z0-9_-]{2,32}$/,
      message: '编码只能包含小写字母、数字、下划线和短横线，长度 2-32',
      trigger: 'blur'
    }
  ],
  providerName: [{ required: true, message: '请输入服务商名称', trigger: 'blur' }],
  baseUrl: [{ required: true, message: '请输入 Base URL', trigger: 'blur' }]
}

function openProviderDialog(row) {
  if (row) {
    providerDialogMode.value = 'edit'
    Object.assign(providerForm, {
      id: row.id,
      providerCode: row.providerCode || '',
      providerName: row.providerName || '',
      baseUrl: row.baseUrl || '',
      apiKey: '',
      enabled: row.enabled ?? 1,
      sort: row.sort ?? 0,
      remark: row.remark || ''
    })
  } else {
    providerDialogMode.value = 'create'
    Object.assign(providerForm, {
      id: null,
      providerCode: '',
      providerName: '',
      baseUrl: '',
      apiKey: '',
      enabled: 1,
      sort: 0,
      remark: ''
    })
  }
  providerDialogVisible.value = true
  nextTick(() => providerFormRef.value?.clearValidate())
}

async function submitProvider() {
  const valid = await providerFormRef.value.validate().catch(() => false)
  if (!valid) return
  providerSaving.value = true
  try {
    const payload = {
      providerName: providerForm.providerName.trim(),
      baseUrl: providerForm.baseUrl.trim(),
      enabled: providerForm.enabled,
      sort: providerForm.sort ?? 0,
      remark: providerForm.remark?.trim() || ''
    }
    const apiKey = providerForm.apiKey?.trim()
    if (apiKey) payload.apiKey = apiKey

    const res = providerDialogMode.value === 'edit'
      ? await updateAiProvider(providerForm.id, payload)
      : await createAiProvider({ ...payload, providerCode: providerForm.providerCode.trim() })

    if (res.code === 200) {
      ElMessage.success(res.message || '保存成功')
      providerDialogVisible.value = false
      await fetchProviders()
      await fetchModels()
    }
  } catch (e) {
    // 响应拦截器已提示错误
  } finally {
    providerSaving.value = false
  }
}

async function handleDeleteProvider(row) {
  try {
    await ElMessageBox.confirm(
      `确定删除服务商「${row.providerName}」吗？其下关联的模型配置也可能被一并清理。`,
      '删除确认',
      { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' }
    )
  } catch (e) {
    return
  }
  try {
    const res = await deleteAiProvider(row.id)
    if (res.code === 200) {
      ElMessage.success(res.message || '删除成功')
      if (filterProviderId.value === row.id) filterProviderId.value = null
      await fetchProviders()
      await fetchModels()
    }
  } catch (e) {
    // 响应拦截器已提示错误
  }
}

async function handleTestProvider(row) {
  providerTestingId.value = row.id
  try {
    const res = await testAiProvider(row.id)
    if (res.code === 200) {
      showTestResult(res.data)
      await fetchProviders()
    }
  } catch (e) {
    // 响应拦截器已提示错误
  } finally {
    providerTestingId.value = null
  }
}

function showTestResult(data) {
  const result = data || {}
  const parts = []
  if (result.modelName) parts.push(`模型 ${result.modelName}`)
  if (result.message) parts.push(result.message)
  if (result.latencyMs != null) parts.push(`耗时 ${result.latencyMs} ms`)
  const suffix = parts.length ? `：${parts.join('，')}` : ''
  if (result.success) {
    ElMessage({
      type: 'success',
      message: `连通性测试成功${suffix}`,
      duration: 4000,
      showClose: true
    })
  } else {
    ElMessage({
      type: 'error',
      message: `连通性测试失败${suffix}`,
      duration: 5000,
      showClose: true
    })
  }
}

// ---------- 模型操作 ----------
const modelDialogVisible = ref(false)
const modelDialogMode = ref('create')
const modelSaving = ref(false)
const modelFormRef = ref(null)
const modelForm = reactive({
  id: null,
  providerId: null,
  modelName: '',
  displayName: '',
  temperature: 0.7,
  maxTokens: 2048,
  topP: 0.7,
  supportsStream: 1,
  supportsTool: 0,
  supportsVision: 0,
  enabled: 1,
  sort: 0,
  remark: ''
})

const modelRules = {
  providerId: [{ required: true, message: '请选择服务商', trigger: 'change' }],
  modelName: [{ required: true, message: '请输入模型名称', trigger: 'blur' }]
}

function openModelDialog(row) {
  if (row) {
    modelDialogMode.value = 'edit'
    Object.assign(modelForm, {
      id: row.id,
      providerId: row.providerId,
      modelName: row.modelName || '',
      displayName: row.displayName || '',
      temperature: row.temperature != null ? Number(row.temperature) : 0.7,
      maxTokens: row.maxTokens ?? 2048,
      topP: row.topP != null ? Number(row.topP) : 0.7,
      supportsStream: row.supportsStream ?? 1,
      supportsTool: row.supportsTool ?? 0,
      supportsVision: row.supportsVision ?? 0,
      enabled: row.enabled ?? 1,
      sort: row.sort ?? 0,
      remark: row.remark || ''
    })
  } else {
    modelDialogMode.value = 'create'
    Object.assign(modelForm, {
      id: null,
      providerId: filterProviderId.value || providers.value[0]?.id || null,
      modelName: '',
      displayName: '',
      temperature: 0.7,
      maxTokens: 2048,
      topP: 0.7,
      supportsStream: 1,
      supportsTool: 0,
      supportsVision: 0,
      enabled: 1,
      sort: 0,
      remark: ''
    })
  }
  modelDialogVisible.value = true
  nextTick(() => modelFormRef.value?.clearValidate())
}

async function submitModel() {
  const valid = await modelFormRef.value.validate().catch(() => false)
  if (!valid) return
  modelSaving.value = true
  try {
    const payload = {
      modelName: modelForm.modelName.trim(),
      displayName: modelForm.displayName?.trim() || '',
      temperature: modelForm.temperature,
      maxTokens: modelForm.maxTokens,
      topP: modelForm.topP,
      supportsStream: modelForm.supportsStream,
      supportsTool: modelForm.supportsTool,
      supportsVision: modelForm.supportsVision,
      enabled: modelForm.enabled,
      sort: modelForm.sort ?? 0,
      remark: modelForm.remark?.trim() || ''
    }
    const res = modelDialogMode.value === 'edit'
      ? await updateAiModel(modelForm.id, payload)
      : await createAiModel({ ...payload, providerId: modelForm.providerId })

    if (res.code === 200) {
      ElMessage.success(res.message || '保存成功')
      modelDialogVisible.value = false
      await fetchModels()
    }
  } catch (e) {
    // 响应拦截器已提示错误
  } finally {
    modelSaving.value = false
  }
}

async function handleDeleteModel(row) {
  try {
    await ElMessageBox.confirm(
      `确定删除模型「${row.modelName}」吗？`,
      '删除确认',
      { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' }
    )
  } catch (e) {
    return
  }
  try {
    const res = await deleteAiModel(row.id)
    if (res.code === 200) {
      ElMessage.success(res.message || '删除成功')
      await fetchModels()
    }
  } catch (e) {
    // 响应拦截器已提示错误
  }
}

async function handleSetDefault(row) {
  defaultingId.value = row.id
  try {
    const res = await setDefaultAiModel(row.id)
    if (res.code === 200) {
      ElMessage.success(res.message || '已设为默认模型')
      await fetchModels()
    }
  } catch (e) {
    // 响应拦截器已提示错误
  } finally {
    defaultingId.value = null
  }
}

async function handleTestModel(row) {
  modelTestingId.value = row.id
  try {
    const res = await testAiModel(row.id)
    if (res.code === 200) {
      showTestResult(res.data)
    }
  } catch (e) {
    // 响应拦截器已提示错误
  } finally {
    modelTestingId.value = null
  }
}
</script>

<style scoped>
.admin-ai {
  max-width: 1280px;
  margin: 0 auto;
}

.section-panel {
  padding: 0;
  margin-bottom: 20px;
  overflow: hidden;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px 16px;
  flex-wrap: wrap;
  padding: 18px 24px;
  border-bottom: 1px solid var(--line);
}

.panel-head .section-title {
  margin-bottom: 4px;
}

.panel-desc {
  margin: 0;
  font-size: 12px;
  color: var(--muted);
}

.panel-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.cell-main {
  color: var(--ink);
  font-weight: 600;
  word-break: break-all;
}

.cell-sub {
  font-size: 12px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
  word-break: break-all;
}

.mono {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--ink-2);
  font-variant-numeric: tabular-nums;
  word-break: break-all;
}

.model-name-line {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.tag-list {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.form-hint {
  margin-top: 4px;
  font-size: 12px;
  color: var(--muted);
  line-height: 1.4;
}

.form-inline-hint {
  margin-left: 10px;
  font-size: 12px;
  color: var(--muted);
}

.switch-row {
  display: flex;
  align-items: center;
  gap: 18px;
  flex-wrap: wrap;
}

.switch-item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--ink-2);
}

@media (max-width: 760px) {
  .panel-head {
    flex-direction: column;
    align-items: flex-start;
  }
  .panel-actions {
    flex-wrap: wrap;
  }
}
</style>
