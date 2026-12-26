<template>
  <div class="login-page">
    <canvas ref="flowCanvasRef" class="flow-canvas" aria-hidden="true"></canvas>
    <div class="bg-drift" aria-hidden="true"></div>
    <div class="login-shell">
      <section class="login-left">
        <header class="brand-head">
          <span class="brand-mark">
            <el-icon :size="18"><Postcard /></el-icon>
          </span>
          <h1 class="brand-name">职达 Agent</h1>
        </header>

        <div class="hero-copy">
          <p class="hero-eyebrow">简历评分 · 模拟面试 · 评估报告</p>
          <h2 class="hero-title">
            <span class="title-line"><span class="title-inner">把简历投出去之前，</span></span>
            <span class="title-line"><span class="title-inner is-late">先在这里<span class="title-accent">练一遍</span>。</span></span>
          </h2>
          <p class="brand-desc">上传简历获取评分和修改建议，按岗位方向进行模拟面试，答完后查看逐题评估报告。</p>
        </div>

        <!-- 动态工作台预览：纯展示，单时钟 rAF 驱动，对读屏隐藏 -->
        <div
          ref="workspaceRef"
          class="workspace"
          aria-hidden="true"
          :class="{ 'is-static': staticDone }"
        >
          <div class="workspace-top">
            <span class="ws-title"><span class="ws-dot"></span>工作台预览</span>
            <span class="ws-count">{{ phaseNo }} / 04</span>
          </div>

          <div class="workspace-main">
            <div class="folio">
              <div ref="sheetRef" class="folio-sheet">
                <div class="folio-head">
                  <span class="folio-avatar"></span>
                  <span class="folio-id">
                    <span class="folio-bar is-strong" style="width: 62%"></span>
                    <span class="folio-bar" style="width: 42%"></span>
                  </span>
                  <span class="folio-chip">PDF</span>
                </div>
                <div class="folio-rule"></div>
                <div class="folio-lines">
                  <span
                    v-for="(line, i) in resumeLines"
                    :key="i"
                    class="folio-line"
                    :class="{ 'is-head': line.head, 'is-lit': i < litCount, 'is-marked': isMarked(i) }"
                    :style="{ width: line.w + '%' }"
                  ></span>
                </div>
                <span class="scan-line"></span>
              </div>
            </div>

            <div class="rail">
              <div class="score-block">
                <div class="score-ring">
                  <svg viewBox="0 0 64 64" aria-hidden="true">
                    <circle class="ring-track" cx="32" cy="32" r="27" />
                    <circle class="ring-value" cx="32" cy="32" r="27" />
                  </svg>
                  <span ref="scoreNumRef" v-once class="score-num"></span>
                </div>
                <div class="score-meta">
                  <span class="score-label">简历评分</span>
                  <span class="score-sub">五维评估 · 满分 100</span>
                </div>
              </div>

              <ol class="steps" :style="{ '--rail-p': staticDone ? 1 : phaseIndex / 3 }">
                <li
                  v-for="(s, i) in steps"
                  :key="s.name"
                  class="step"
                  :style="{ '--step-i': i }"
                  :class="{
                    'is-done': staticDone || i < phaseIndex,
                    'is-active': !staticDone && i === phaseIndex
                  }"
                >
                  <span class="step-node">
                    <el-icon v-if="staticDone || i < phaseIndex" :size="10"><Check /></el-icon>
                  </span>
                  <span class="step-text">
                    <span class="step-name">{{ s.name }}</span>
                    <span class="step-desc">{{ s.desc }}</span>
                  </span>
                </li>
              </ol>
            </div>
          </div>

          <div class="workspace-foot">
            <span class="console-mark">›</span>
            <span class="console-line">
              <span ref="consoleTextRef" v-once class="console-text"></span><span v-if="typing" class="console-caret"></span>
            </span>
          </div>
        </div>
      </section>

      <section class="login-right">
        <div class="login-form-wrapper">
          <el-tabs v-model="activeTab" class="login-tabs" stretch>
            <el-tab-pane label="登录" name="login">
              <el-form ref="loginFormRef" :model="loginForm" :rules="rules" label-width="0" class="login-form">
                <el-form-item prop="phone">
                  <el-input
                    v-model="loginForm.phone"
                    placeholder="手机号"
                    size="large"
                    :prefix-icon="Iphone"
                    autocomplete="tel"
                    inputmode="numeric"
                    aria-label="手机号"
                  />
                </el-form-item>
                <el-form-item prop="password">
                  <el-input
                    v-model="loginForm.password"
                    type="password"
                    placeholder="密码"
                    size="large"
                    :prefix-icon="Lock"
                    show-password
                    autocomplete="current-password"
                    aria-label="密码"
                  />
                </el-form-item>
                <el-form-item>
                  <el-button type="primary" size="large" :loading="loading" class="submit-btn" @click="handleLogin">
                    登录
                  </el-button>
                </el-form-item>
              </el-form>
            </el-tab-pane>
            <el-tab-pane label="注册" name="register">
              <el-form ref="registerFormRef" :model="registerForm" :rules="registerRules" label-width="0" class="login-form">
                <el-form-item prop="username">
                  <el-input
                    v-model="registerForm.username"
                    placeholder="用户名"
                    size="large"
                    :prefix-icon="User"
                    autocomplete="username"
                    aria-label="用户名"
                  />
                </el-form-item>
                <el-form-item prop="phone">
                  <el-input
                    v-model="registerForm.phone"
                    placeholder="手机号"
                    size="large"
                    :prefix-icon="Iphone"
                    maxlength="11"
                    autocomplete="tel"
                    inputmode="numeric"
                    aria-label="手机号"
                  />
                </el-form-item>
                <el-form-item prop="email">
                  <el-input
                    v-model="registerForm.email"
                    placeholder="邮箱（选填）"
                    size="large"
                    :prefix-icon="Message"
                    autocomplete="email"
                    aria-label="邮箱（选填）"
                  />
                </el-form-item>
                <el-form-item prop="password">
                  <el-input
                    v-model="registerForm.password"
                    type="password"
                    placeholder="密码"
                    size="large"
                    :prefix-icon="Lock"
                    show-password
                    autocomplete="new-password"
                    aria-label="密码"
                  />
                </el-form-item>
                <el-form-item prop="confirmPassword">
                  <el-input
                    v-model="registerForm.confirmPassword"
                    type="password"
                    placeholder="确认密码"
                    size="large"
                    :prefix-icon="Lock"
                    show-password
                    autocomplete="new-password"
                    aria-label="确认密码"
                  />
                </el-form-item>
                <el-form-item prop="code">
                  <div class="code-input">
                    <el-input
                      v-model="registerForm.code"
                      placeholder="验证码"
                      size="large"
                      maxlength="4"
                      inputmode="numeric"
                      autocomplete="one-time-code"
                      aria-label="验证码"
                    />
                    <el-button size="large" :disabled="codeSending || countdown > 0" @click="handleSendCode" class="code-btn">
                      {{ countdown > 0 ? `${countdown}s` : '获取验证码' }}
                    </el-button>
                  </div>
                </el-form-item>
                <el-form-item>
                  <el-button type="primary" size="large" :loading="loading" class="submit-btn" @click="handleRegister">
                    注册
                  </el-button>
                </el-form-item>
              </el-form>
            </el-tab-pane>
          </el-tabs>

          <p class="form-switch">
            <Transition name="switch" mode="out-in">
              <span :key="activeTab" class="switch-text">
                <template v-if="activeTab === 'login'">
                  还没有账号？<button type="button" class="switch-link" @click="activeTab = 'register'">去注册</button>
                </template>
                <template v-else>
                  已有账号？<button type="button" class="switch-link" @click="activeTab = 'login'">去登录</button>
                </template>
              </span>
            </Transition>
          </p>
        </div>
      </section>
    </div>

    <el-dialog
      v-model="deviceVerifyVisible"
      title="新设备登录验证"
      width="400px"
      :close-on-click-modal="false"
    >
      <div class="verify-body">
        <p class="verify-tip">验证码已发送至 {{ verifyPhone }}，5 分钟内有效。</p>
        <el-input
          v-model="verifyForm.smsCode"
          placeholder="请输入 6 位验证码"
          size="large"
          maxlength="6"
        />
      </div>
      <template #footer>
        <el-button @click="deviceVerifyVisible = false">取消</el-button>
        <el-button :disabled="verifyCountdown > 0" @click="handleResendDeviceCode">
          {{ verifyCountdown > 0 ? `${verifyCountdown}s 后重发` : '重新发送' }}
        </el-button>
        <el-button type="primary" :loading="verifyLoading" @click="handleVerifyDevice">
          验证并登录
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { User, Lock, Iphone, Message } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { login, register, sendSms, verifyDevice, resendDeviceCode } from '../api/user'
import { useUserStore } from '../store/user'

const router = useRouter()
const userStore = useUserStore()

const activeTab = ref('login')
const loading = ref(false)

const deviceVerifyVisible = ref(false)
const verifyLoading = ref(false)
const verifyPhone = ref('')
const verifyCountdown = ref(0)
const verifyForm = reactive({ challengeId: '', smsCode: '' })
let verifyTimer = null

const loginForm = reactive({ phone: '', password: '' })
const loginFormRef = ref(null)
const rules = {
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '手机号格式不正确', trigger: 'blur' }
  ],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }]
}

async function handleLogin() {
  const valid = await loginFormRef.value.validate().catch(() => false)
  if (!valid) return
  loading.value = true
  try {
    const res = await login({ phone: loginForm.phone, password: loginForm.password })
    if (res.code === 200) {
      if (res.data?.needDeviceVerify) {
        verifyForm.challengeId = res.data.challengeId
        verifyForm.smsCode = ''
        verifyPhone.value = res.data.phoneMasked || ''
        deviceVerifyVisible.value = true
        startVerifyCountdown(60)
        return
      }

      userStore.setToken(res.data.token)
      userStore.setUserInfo(res.data)
      ElMessage.success('登录成功')
      router.push('/dashboard')
    }
  } finally {
    loading.value = false
  }
}

function startVerifyCountdown(seconds) {
  if (verifyTimer) {
    clearInterval(verifyTimer)
  }
  verifyCountdown.value = seconds
  verifyTimer = setInterval(() => {
    verifyCountdown.value--
    if (verifyCountdown.value <= 0) {
      clearInterval(verifyTimer)
      verifyTimer = null
    }
  }, 1000)
}

async function handleVerifyDevice() {
  if (!verifyForm.smsCode) {
    ElMessage.warning('请输入验证码')
    return
  }
  verifyLoading.value = true
  try {
    const res = await verifyDevice({
      challengeId: verifyForm.challengeId,
      smsCode: verifyForm.smsCode
    })
    if (res.code === 200) {
      userStore.setToken(res.data.token)
      userStore.setUserInfo(res.data)
      deviceVerifyVisible.value = false
      ElMessage.success('登录成功')
      router.push('/dashboard')
    }
  } catch (e) {
    // 响应拦截器已经提示错误
  } finally {
    verifyLoading.value = false
  }
}

async function handleResendDeviceCode() {
  if (verifyCountdown.value > 0) {
    return
  }
  try {
    const res = await resendDeviceCode(verifyForm.challengeId)
    if (res.code === 200) {
      ElMessage.success('验证码已重新发送')
      startVerifyCountdown(60)
    }
  } catch (e) {
    // 响应拦截器已经提示错误
  }
}

const codeSending = ref(false)
const countdown = ref(0)
let countdownTimer = null

async function handleSendCode() {
  if (!/^1[3-9]\d{9}$/.test(registerForm.phone)) {
    ElMessage.warning('请输入正确的手机号')
    return
  }
  codeSending.value = true
  try {
    const res = await sendSms(registerForm.phone)
    if (res.code === 200) {
      ElMessage.success('验证码已发送')
      countdown.value = 60
      countdownTimer = setInterval(() => {
        countdown.value--
        if (countdown.value <= 0) {
          clearInterval(countdownTimer)
          countdownTimer = null
        }
      }, 1000)
    }
  } finally {
    codeSending.value = false
  }
}

const registerForm = reactive({
  username: '',
  phone: '',
  email: '',
  password: '',
  confirmPassword: '',
  code: ''
})
const registerFormRef = ref(null)
const registerRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '手机号格式不正确', trigger: 'blur' }
  ],
  email: [{ type: 'email', message: '邮箱格式不正确', trigger: 'blur', required: false }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码至少6位', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请确认密码', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        if (value !== registerForm.password) {
          callback(new Error('两次密码不一致'))
        } else {
          callback()
        }
      }, trigger: 'blur'
    }
  ],
  code: [
    { required: true, message: '请输入验证码', trigger: 'blur' },
    { len: 4, message: '验证码为4位', trigger: 'blur' }
  ]
}

async function handleRegister() {
  const valid = await registerFormRef.value.validate().catch(() => false)
  if (!valid) return
  loading.value = true
  try {
    const res = await register({
      username: registerForm.username,
      password: registerForm.password,
      phone: registerForm.phone,
      email: registerForm.email || undefined,
      code: registerForm.code
    })
    if (res.code === 200) {
      ElMessage.success('注册成功，请登录')
      activeTab.value = 'login'
      loginForm.phone = registerForm.phone
    }
  } finally {
    loading.value = false
  }
}

/* ---------- 登录页流动背景：Canvas 2D 墨蓝丝带 / 水墨等高线，单时钟 16s 无缝循环 ---------- */
// 所有形状由少量整数倍谐波叠加而成：t 每走 FLOW_LOOP 秒，相位回到起点，画面无缝衔接。
const TAU = Math.PI * 2
const FLOW_LOOP = 16
const FLOW_STATIC_T = 2.6 // 减少动态效果时的静止构图时间点
const FLOW_BLEED = 120 // 画布左右外扩采样，避免曲线在边缘露头
const FLOW_SEG = 46 // 丝带采样段数
const FLOW_TOP = new Float32Array(FLOW_SEG + 1)
const FLOW_BOT = new Float32Array(FLOW_SEG + 1)
const FLOW_XS = new Float32Array(FLOW_SEG + 1)

// 丝带：base=中心线基准高度(占视口高)，slope=斜率，width=最大带宽(px @ 900 高)
// waves: [振幅(占视口高), 水平波长(px), 时间谐波(整数), 初相]
const FLOW_RIBBONS = [
  {
    // 底层淡蓝宽绸，铺出体积
    base: 0.58, slope: -0.16, width: 220, ph: 0.4,
    waves: [[0.105, 1080, 1, 0.0], [0.042, 540, 2, 1.7], [0.02, 320, 3, 0.6]],
    fill: ['rgba(202,216,232,0.55)', 'rgba(220,230,242,0.16)', 'rgba(176,195,218,0.40)'],
    edge: '31,58,95', edgeA: 0.20, sheen: 0.5
  },
  {
    // 主墨蓝丝带：从左下向右上回旋
    base: 0.71, slope: -0.24, width: 98, ph: 1.9,
    waves: [[0.125, 980, 1, 2.1], [0.05, 470, 2, 0.3], [0.024, 300, 3, 1.2]],
    fill: ['rgba(31,58,95,0.15)', 'rgba(71,103,143,0.05)', 'rgba(31,58,95,0.12)'],
    edge: '22,43,71', edgeA: 0.44, sheen: 0.72
  },
  {
    // 上部中调蓝灰绸带
    base: 0.28, slope: 0.14, width: 86, ph: 4.2,
    waves: [[0.10, 860, 1, 4.4], [0.04, 430, 2, 2.2], [0.018, 270, 3, 0.1]],
    fill: ['rgba(71,103,143,0.13)', 'rgba(142,168,198,0.04)', 'rgba(71,103,143,0.10)'],
    edge: '31,58,95', edgeA: 0.34, sheen: 0.6
  },
  {
    // 斜穿画面的浅色薄纱
    base: 0.46, slope: -0.30, width: 148, ph: 2.8,
    waves: [[0.09, 1180, 1, 1.2], [0.036, 560, 2, 4.0], [0.016, 340, 3, 2.5]],
    fill: ['rgba(220,230,242,0.50)', 'rgba(252,252,251,0.22)', 'rgba(179,197,219,0.34)'],
    edge: '31,58,95', edgeA: 0.17, sheen: 0.66
  },
  {
    // 顶部细墨带
    base: 0.10, slope: 0.18, width: 46, ph: 5.1,
    waves: [[0.075, 760, 1, 5.2], [0.032, 390, 2, 1.0]],
    fill: ['rgba(31,58,95,0.18)', 'rgba(31,58,95,0.04)', 'rgba(22,43,71,0.13)'],
    edge: '22,43,71', edgeA: 0.46, sheen: 0.5
  },
  {
    // 底部中调回流
    base: 0.89, slope: 0.10, width: 112, ph: 0.9,
    waves: [[0.085, 920, 1, 3.3], [0.038, 480, 2, 5.3], [0.016, 290, 3, 0.8]],
    fill: ['rgba(142,168,198,0.24)', 'rgba(220,230,242,0.06)', 'rgba(95,122,156,0.17)'],
    edge: '31,58,95', edgeA: 0.28, sheen: 0.6
  },
  {
    // 一笔细墨线：像水中游走的墨迹
    base: 0.54, slope: -0.42, width: 17, ph: 3.6,
    waves: [[0.115, 1040, 1, 0.7], [0.045, 510, 2, 3.4], [0.02, 330, 3, 5.0]],
    fill: ['rgba(22,43,71,0.50)', 'rgba(31,58,95,0.18)', 'rgba(22,43,71,0.42)'],
    edge: '22,43,71', edgeA: 0.5, sheen: 0
  },
  {
    // 右侧淡绸
    base: 0.20, slope: 0.26, width: 120, ph: 4.9,
    waves: [[0.08, 1000, 1, 2.6], [0.03, 500, 2, 0.5], [0.014, 310, 3, 3.9]],
    fill: ['rgba(179,197,219,0.42)', 'rgba(252,252,251,0.16)', 'rgba(142,168,198,0.26)'],
    edge: '31,58,95', edgeA: 0.24, sheen: 0.6
  },
  {
    // 右下深调收尾
    base: 0.96, slope: -0.14, width: 64, ph: 1.4,
    waves: [[0.07, 800, 1, 4.8], [0.03, 410, 2, 1.9]],
    fill: ['rgba(31,58,95,0.12)', 'rgba(71,103,143,0.03)', 'rgba(22,43,71,0.10)'],
    edge: '22,43,71', edgeA: 0.32, sheen: 0.45
  }
]

// 水墨等高线 / 流速线：稳定种子生成，避免每帧随机抖动
function flowRng(seed) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

const FLOW_STREAMS = (() => {
  const rng = flowRng(20261221)
  const list = []
  const total = 26
  for (let j = 0; j < total; j++) {
    const dashed = j % 4 === 1
    const m1 = 1 + Math.floor(rng() * 3)
    const m2 = 1 + Math.floor(rng() * 3)
    list.push({
      base: (j + 0.5) / total + (rng() - 0.5) * 0.03,
      slope: (rng() - 0.5) * 0.36,
      waves: [
        [0.03 + rng() * 0.05, 420 + rng() * 480, m1, rng() * TAU],
        [0.012 + rng() * 0.026, 220 + rng() * 230, m2, rng() * TAU]
      ],
      dashed,
      alpha: dashed ? 0.30 + rng() * 0.10 : 0.09 + rng() * 0.18,
      width: dashed ? 1.2 + rng() * 0.4 : 0.7 + rng() * 0.7,
      color: dashed ? '22,43,71' : '31,58,95'
    })
  }
  return list
})()

// 墨点：沿某条流速线漂移，带一小段拖尾
const FLOW_MOTES = (() => {
  const rng = flowRng(71031)
  const list = []
  for (let i = 0; i < 38; i++) {
    list.push({
      x0: rng(),
      stream: Math.floor(rng() * FLOW_STREAMS.length),
      speed: 1 + Math.floor(rng() * 2),
      dir: rng() < 0.5 ? -1 : 1,
      off: (rng() - 0.5) * 26,
      size: 1.1 + rng() * 1.6,
      alpha: 0.22 + rng() * 0.26
    })
  }
  return list
})()

// 慢速水墨团：预渲染径向渐变精灵，按 Lissajous 轨迹漂移
const FLOW_BLOBS = [
  { sprite: 0, cx: 0.24, cy: 0.26, r: 0.44, ax: 0.05, ay: 0.07, m1: 1, m2: 2, ph: 0.3, alpha: 0.17 },
  { sprite: 0, cx: 0.36, cy: 0.78, r: 0.40, ax: 0.06, ay: 0.06, m1: 2, m2: 1, ph: 2.4, alpha: 0.16 },
  { sprite: 0, cx: 0.06, cy: 0.62, r: 0.34, ax: 0.04, ay: 0.08, m1: 1, m2: 1, ph: 4.4, alpha: 0.15 },
  { sprite: 0, cx: 0.95, cy: 0.30, r: 0.34, ax: 0.03, ay: 0.08, m1: 2, m2: 2, ph: 1.1, alpha: 0.12 },
  { sprite: 1, cx: 0.14, cy: 0.14, r: 0.36, ax: 0.05, ay: 0.06, m1: 1, m2: 1, ph: 1.8, alpha: 0.85 },
  { sprite: 1, cx: 0.30, cy: 0.55, r: 0.42, ax: 0.04, ay: 0.09, m1: 2, m2: 1, ph: 3.9, alpha: 0.72 },
  { sprite: 1, cx: 0.86, cy: 0.84, r: 0.34, ax: 0.05, ay: 0.05, m1: 1, m2: 2, ph: 5.5, alpha: 0.66 }
]

const flowCanvasRef = ref(null)
const flow = {
  ctx: null,
  w: 0,
  h: 0,
  dpr: 1,
  sprites: [],
  ribbons: [],
  lastT: FLOW_STATIC_T,
  ready: false
}

function flowWaveY(cfg, x, p, w, h) {
  let y = cfg.base * h + cfg.slope * (x - w * 0.46)
  const waves = cfg.waves
  for (let i = 0; i < waves.length; i++) {
    const wv = waves[i]
    y += wv[0] * h * Math.sin((x / wv[1]) * TAU + wv[2] * p + wv[3])
  }
  return y
}

function buildFlowSprites() {
  const make = (stops) => {
    const c = document.createElement('canvas')
    c.width = 256
    c.height = 256
    const g = c.getContext('2d')
    const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128)
    for (const s of stops) grad.addColorStop(s[0], s[1])
    g.fillStyle = grad
    g.fillRect(0, 0, 256, 256)
    return c
  }
  flow.sprites = [
    make([
      [0, 'rgba(31,58,95,0.62)'],
      [0.42, 'rgba(31,58,95,0.26)'],
      [0.75, 'rgba(31,58,95,0.07)'],
      [1, 'rgba(31,58,95,0)']
    ]),
    make([
      [0, 'rgba(252,252,251,0.85)'],
      [0.45, 'rgba(232,238,245,0.5)'],
      [0.78, 'rgba(220,230,242,0.14)'],
      [1, 'rgba(220,230,242,0)']
    ])
  ]
}

// 尺寸变化时重建与尺寸相关的派生量（渐变、波长、带宽），每帧零分配
function layoutFlow() {
  const w = flow.w
  const h = flow.h
  if (!w || !h) return
  const scale = Math.min(1.25, Math.max(0.62, h / 900))
  flow.ribbons = FLOW_RIBBONS.map((cfg) => {
    const wPx = cfg.width * scale
    const y0 = (cfg.base - 0.28) * h
    const y1 = (cfg.base + 0.28) * h
    const grad = flow.ctx.createLinearGradient(0, y0, 0, y1)
    grad.addColorStop(0, cfg.fill[0])
    grad.addColorStop(0.46, cfg.fill[1])
    grad.addColorStop(1, cfg.fill[2])

    const edgeGrad = flow.ctx.createLinearGradient(-80, 0, w + 80, 0)
    const ea = cfg.edgeA
    edgeGrad.addColorStop(0, `rgba(${cfg.edge},0)`)
    edgeGrad.addColorStop(0.18, `rgba(${cfg.edge},${(ea * 0.85).toFixed(3)})`)
    edgeGrad.addColorStop(0.5, `rgba(${cfg.edge},${ea.toFixed(3)})`)
    edgeGrad.addColorStop(0.8, `rgba(${cfg.edge},${(ea * 0.7).toFixed(3)})`)
    edgeGrad.addColorStop(1, `rgba(${cfg.edge},0)`)

    const sheenGrad = flow.ctx.createLinearGradient(-80, 0, w + 80, 0)
    const sa = cfg.sheen
    sheenGrad.addColorStop(0, 'rgba(252,252,251,0)')
    sheenGrad.addColorStop(0.24, `rgba(252,252,251,${(sa * 0.75).toFixed(3)})`)
    sheenGrad.addColorStop(0.55, `rgba(252,252,251,${sa.toFixed(3)})`)
    sheenGrad.addColorStop(0.82, `rgba(252,252,251,${(sa * 0.5).toFixed(3)})`)
    sheenGrad.addColorStop(1, 'rgba(252,252,251,0)')

    return { ...cfg, wPx, grad, edgeGrad, sheenGrad }
  })
}

function resizeFlow() {
  const canvas = flowCanvasRef.value
  if (!canvas) return
  const rect = canvas.getBoundingClientRect()
  const w = Math.max(1, Math.round(rect.width))
  const h = Math.max(1, Math.round(rect.height))
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  flow.w = w
  flow.h = h
  flow.dpr = dpr
  canvas.width = Math.round(w * dpr)
  canvas.height = Math.round(h * dpr)
  if (!flow.ctx) flow.ctx = canvas.getContext('2d', { alpha: true })
  if (flow.ctx) flow.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  layoutFlow()
  renderFlow(flow.lastT)
}

function renderFlow(timeSec) {
  const ctx = flow.ctx
  const w = flow.w
  const h = flow.h
  if (!ctx || !w || !h || !flow.ribbons.length) return
  flow.lastT = timeSec
  const t = ((timeSec % FLOW_LOOP) + FLOW_LOOP) % FLOW_LOOP
  const p = (t / FLOW_LOOP) * TAU
  const x0 = -FLOW_BLEED
  const x1 = w + FLOW_BLEED

  ctx.clearRect(0, 0, w, h)

  // 1) 水墨团：慢速呼吸的明暗层次
  for (let i = 0; i < FLOW_BLOBS.length; i++) {
    const b = FLOW_BLOBS[i]
    const bx = (b.cx + b.ax * Math.cos(p * b.m1 + b.ph)) * w
    const by = (b.cy + b.ay * Math.sin(p * b.m2 + b.ph * 1.31)) * h
    const br = b.r * Math.max(w, h)
    ctx.globalAlpha = b.alpha
    ctx.drawImage(flow.sprites[b.sprite], bx - br, by - br, br * 2, br * 2)
  }
  ctx.globalAlpha = 1

  // 2) 丝带：两条同源曲线夹成的半透明带 + 墨线勾边 + 丝面高光
  const SEG = FLOW_SEG
  const step = (x1 - x0) / SEG
  for (let i = 0; i < flow.ribbons.length; i++) {
    const r = flow.ribbons[i]
    const breathe = 0.8 + 0.2 * Math.sin(p + r.ph)
    const halfMax = r.wPx * 0.5 * breathe
    const taperLen = r.wPx * 5.2
    for (let s = 0; s <= SEG; s++) {
      const x = x0 + s * step
      const cy = flowWaveY(r, x, p, w, h)
      const half = halfMax * (0.7 + 0.3 * Math.sin((x / taperLen) * TAU + p * 2 + r.ph * 1.7))
      FLOW_TOP[s] = cy - half
      FLOW_BOT[s] = cy + half
      FLOW_XS[s] = x
    }
    ctx.beginPath()
    ctx.moveTo(FLOW_XS[0], FLOW_TOP[0])
    for (let s = 1; s <= SEG; s++) ctx.lineTo(FLOW_XS[s], FLOW_TOP[s])
    for (let s = SEG; s >= 0; s--) ctx.lineTo(FLOW_XS[s], FLOW_BOT[s])
    ctx.closePath()
    ctx.fillStyle = r.grad
    ctx.fill()

    // 上缘墨线
    ctx.beginPath()
    ctx.moveTo(FLOW_XS[0], FLOW_TOP[0])
    for (let s = 1; s <= SEG; s++) ctx.lineTo(FLOW_XS[s], FLOW_TOP[s])
    ctx.strokeStyle = r.edgeGrad
    ctx.lineWidth = 1.1
    ctx.stroke()

    // 丝面高光：贴近上缘的细亮线
    if (r.sheen > 0) {
      ctx.beginPath()
      ctx.moveTo(FLOW_XS[0], FLOW_TOP[0] + (FLOW_BOT[0] - FLOW_TOP[0]) * 0.3)
      for (let s = 1; s <= SEG; s++) {
        ctx.lineTo(FLOW_XS[s], FLOW_TOP[s] + (FLOW_BOT[s] - FLOW_TOP[s]) * 0.3)
      }
      ctx.strokeStyle = r.sheenGrad
      ctx.lineWidth = 1.3
      ctx.stroke()
    }
  }

  // 3) 等高线 / 流速线 / 粒子流
  const LSEG = 76
  const lstep = (x1 - x0) / LSEG
  for (let j = 0; j < FLOW_STREAMS.length; j++) {
    const st = FLOW_STREAMS[j]
    ctx.beginPath()
    for (let s = 0; s <= LSEG; s++) {
      const x = x0 + s * lstep
      const y = flowWaveY(st, x, p, w, h)
      if (s === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    if (st.dashed) {
      // 虚线沿流向匀速游走：每个循环正好推进整数个虚线周期，无缝衔接
      const period = 13
      ctx.setLineDash([2, period - 2])
      ctx.lineDashOffset = -(p / TAU) * period * 4
    } else {
      ctx.setLineDash([])
    }
    ctx.strokeStyle = `rgba(${st.color},${st.alpha})`
    ctx.lineWidth = st.width
    ctx.lineCap = 'round'
    ctx.stroke()
  }
  ctx.setLineDash([])

  // 4) 墨点：沿流速线漂移，带短拖尾
  const span = w + 160
  for (let i = 0; i < FLOW_MOTES.length; i++) {
    const m = FLOW_MOTES[i]
    const st = FLOW_STREAMS[m.stream]
    const travel = m.x0 + m.dir * m.speed * (t / FLOW_LOOP)
    const fx = ((travel % 1) + 1) % 1
    const x = fx * span - 80
    const y = flowWaveY(st, x, p, w, h) + m.off + 5 * Math.sin(p * 2 + m.off)
    const prevTravel = travel - m.dir * m.speed * (0.16 / FLOW_LOOP)
    const pfx = ((prevTravel % 1) + 1) % 1
    const px = pfx * span - 80
    const py = flowWaveY(st, px, p, w, h) + m.off + 5 * Math.sin(p * 2 + m.off)
    ctx.fillStyle = `rgba(31,58,95,${m.alpha})`
    if (Math.abs(x - px) < 120) {
      ctx.beginPath()
      ctx.moveTo(px, py)
      ctx.lineTo(x, y)
      ctx.strokeStyle = `rgba(31,58,95,${(m.alpha * 0.55).toFixed(3)})`
      ctx.lineWidth = m.size * 0.8
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.arc(x, y, m.size, 0, TAU)
    ctx.fill()
  }
}

/* ---------- 登录页动态预览：单时钟 rAF，只改少量 CSS 变量与文本 ---------- */
// 循环叙事：解析简历（扫描 + 逐行高亮）→ 五维评分（环形计数）→ 模拟面试（打字机）→ 评估报告（批注）
const steps = [
  { name: '上传简历', desc: '读取教育、经历与技能' },
  { name: '简历评分', desc: '五个维度逐项给出建议' },
  { name: '模拟面试', desc: '按技能方向与难度出题' },
  { name: '评估报告', desc: '总体评分、优势与改进建议' }
]
const consoleLines = [
  '解析简历：读取 3 段经历与 12 项技能',
  '五维评分：内容 86 · 结构 90 · 技能 84 · 表达 82 · 匹配 88',
  '模拟面试：说说你做过的一次性能优化，如何定位瓶颈？',
  '评估报告：3 条优势、2 条改进建议已生成'
]
const resumeLines = [
  { w: 84, head: false },
  { w: 62, head: false },
  { w: 32, head: true },
  { w: 92, head: false },
  { w: 74, head: false },
  { w: 86, head: false },
  { w: 30, head: true },
  { w: 90, head: false },
  { w: 54, head: false }
]
const markedLines = [3, 5, 8]
const FINAL_SCORE = 86
const RING_C = 2 * Math.PI * 27
const PHASE_MS = 3000
const CYCLE_MS = PHASE_MS * 4
const AMBIENT_DELAY = 700
const TYPE_START = 220
const TYPE_UNIT = 30
const PUNCT = /[，。？、：；·]/

// 打字机节奏：标点后多停两拍，整行仍然轻快
const consoleTimelines = consoleLines.map((text) => {
  const chars = Array.from(text)
  const times = []
  let acc = 0
  for (const ch of chars) {
    acc += TYPE_UNIT
    times.push(acc)
    if (PUNCT.test(ch)) acc += TYPE_UNIT * 3
  }
  return { chars, times, total: acc }
})

const workspaceRef = ref(null)
const sheetRef = ref(null)
const scoreNumRef = ref(null)
const consoleTextRef = ref(null)

const phaseIndex = ref(0)
const litCount = ref(0)
const markedCount = ref(0)
const typing = ref(false)
const staticDone = ref(false)

const phaseNo = computed(() => (staticDone.value ? '04' : String(phaseIndex.value + 1).padStart(2, '0')))

function isMarked(i) {
  const order = markedLines.indexOf(i)
  return order > -1 && order < markedCount.value
}

let rafId = 0
let clock = 0
let lastTs = 0
let sheetHeight = 150
let resizeObserver = null
let motionQuery = null
let lastChars = -1
let lastPhase = -1
let lastLit = -1
let lastMarked = -1
let lastScore = -1
let lastTyping = null

function measureSheet() {
  if (sheetRef.value && sheetRef.value.clientHeight > 0) {
    sheetHeight = sheetRef.value.clientHeight
  }
}

function setVars(scanY, scanOp, ringOffset) {
  const el = workspaceRef.value
  if (!el) return
  el.style.setProperty('--scan-y', scanY.toFixed(1) + 'px')
  el.style.setProperty('--scan-o', scanOp.toFixed(3))
  el.style.setProperty('--ring-offset', ringOffset.toFixed(2))
}

function resetSnapshots() {
  lastChars = -1
  lastPhase = -1
  lastLit = -1
  lastMarked = -1
  lastScore = -1
  lastTyping = null
}

function applyStatic() {
  staticDone.value = true
  phaseIndex.value = 0
  litCount.value = resumeLines.length
  markedCount.value = markedLines.length
  typing.value = false
  if (scoreNumRef.value) scoreNumRef.value.textContent = String(FINAL_SCORE)
  if (consoleTextRef.value) consoleTextRef.value.textContent = consoleLines[3]
  setVars(0, 0, RING_C * (1 - FINAL_SCORE / 100))
  resetSnapshots()
}

function charsAt(timeline, pt) {
  const t = pt - TYPE_START
  if (t <= 0) return 0
  let n = 0
  while (n < timeline.times.length && timeline.times[n] <= t) n++
  return n
}

function renderFrame(ambient) {
  if (staticDone.value) return
  const t = Math.max(0, ambient)
  const cycleT = t % CYCLE_MS
  const phase = Math.floor(cycleT / PHASE_MS)
  const pt = cycleT - phase * PHASE_MS
  const timeline = consoleTimelines[phase]

  // 阶段 0：扫描线自上而下，逐行点亮
  let scanP = 1
  let scanOp = 0
  let lit = resumeLines.length
  if (phase === 0) {
    const raw = Math.min(1, Math.max(0, pt / 2500))
    scanP = raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2
    scanOp = pt < 80 ? pt / 80 : pt > 2800 ? Math.max(0, 1 - (pt - 2800) / 200) : 1
    lit = Math.min(resumeLines.length, Math.floor(scanP * resumeLines.length + 0.001))
  }
  const scanY = 8 + scanP * Math.max(0, sheetHeight - 16)

  // 阶段 1：评分环形填充 0 → 86
  let score = 0
  if (phase === 1) {
    const r = Math.min(1, Math.max(0, (pt - 150) / 2200))
    score = Math.round(FINAL_SCORE * (1 - Math.pow(1 - r, 3)))
  } else if (phase >= 2) {
    score = FINAL_SCORE
  }

  // 阶段 3：批注逐条落位
  let marked = 0
  if (phase === 3) {
    for (let i = 0; i < markedLines.length; i++) {
      if (pt >= 350 + i * 450) marked++
    }
  }

  // 当前阶段文案逐字打出
  const chars = charsAt(timeline, pt)
  const lineLen = timeline.chars.length
  const isTyping = pt >= TYPE_START - 150 && chars < lineLen

  if (phase !== lastPhase) {
    phaseIndex.value = phase
    lastPhase = phase
  }
  if (lit !== lastLit) {
    litCount.value = lit
    lastLit = lit
  }
  if (marked !== lastMarked) {
    markedCount.value = marked
    lastMarked = marked
  }
  if (score !== lastScore) {
    if (scoreNumRef.value) scoreNumRef.value.textContent = String(score)
    lastScore = score
  }
  if (chars !== lastChars) {
    if (consoleTextRef.value) consoleTextRef.value.textContent = timeline.chars.slice(0, chars).join('')
    lastChars = chars
  }
  if (isTyping !== lastTyping) {
    typing.value = isTyping
    lastTyping = isTyping
  }

  setVars(scanY, scanOp, RING_C * (1 - score / 100))
}

function tick(now) {
  if (!lastTs) lastTs = now
  const dt = Math.min(now - lastTs, 100)
  lastTs = now
  clock += dt
  renderFrame(clock - AMBIENT_DELAY)
  renderFlow(clock / 1000)
  rafId = requestAnimationFrame(tick)
}

function startLoop() {
  if (rafId || staticDone.value) return
  lastTs = 0
  rafId = requestAnimationFrame(tick)
}

function stopLoop() {
  if (rafId) cancelAnimationFrame(rafId)
  rafId = 0
  lastTs = 0
}

function onVisibilityChange() {
  if (document.hidden) {
    stopLoop()
  } else if (!staticDone.value && !rafId) {
    startLoop()
  }
}

function onMotionChange() {
  if (!motionQuery) return
  if (motionQuery.matches) {
    stopLoop()
    applyStatic()
    renderFlow(FLOW_STATIC_T)
  } else {
    staticDone.value = false
    resetSnapshots()
    renderFrame(-AMBIENT_DELAY)
    renderFlow(clock / 1000)
    if (!document.hidden) startLoop()
  }
}

function onFlowResize() {
  resizeFlow()
}

let flowResizeObserver = null

onMounted(() => {
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  buildFlowSprites()
  resizeFlow()
  if (typeof ResizeObserver !== 'undefined' && flowCanvasRef.value) {
    flowResizeObserver = new ResizeObserver(onFlowResize)
    flowResizeObserver.observe(flowCanvasRef.value)
  }
  window.addEventListener('resize', onFlowResize)
  measureSheet()
  if (typeof ResizeObserver !== 'undefined' && sheetRef.value) {
    resizeObserver = new ResizeObserver(measureSheet)
    resizeObserver.observe(sheetRef.value)
  }
  document.addEventListener('visibilitychange', onVisibilityChange)
  if (motionQuery.addEventListener) {
    motionQuery.addEventListener('change', onMotionChange)
  } else if (motionQuery.addListener) {
    motionQuery.addListener(onMotionChange)
  }
  if (motionQuery.matches) {
    applyStatic()
    renderFlow(FLOW_STATIC_T)
  } else {
    renderFrame(-AMBIENT_DELAY)
    if (!document.hidden) startLoop()
  }
})

onBeforeUnmount(() => {
  stopLoop()
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }
  if (flowResizeObserver) {
    flowResizeObserver.disconnect()
    flowResizeObserver = null
  }
  window.removeEventListener('resize', onFlowResize)
  document.removeEventListener('visibilitychange', onVisibilityChange)
  if (motionQuery) {
    if (motionQuery.removeEventListener) {
      motionQuery.removeEventListener('change', onMotionChange)
    } else if (motionQuery.removeListener) {
      motionQuery.removeListener(onMotionChange)
    }
  }
})
</script>

<style scoped>
.login-page {
  /* 登录页专属冷灰蓝配色：仅在此作用域内覆盖全局变量，不影响其余页面 */
  --login-canvas: #e8ebf0;
  --login-surface: #fcfcfb;
  --login-surface-2: #f3f5f8;
  --login-ink: #14181d;
  --login-ink-2: #3e4753;
  --login-muted: #434d5a;
  --login-line: #dce1e8;
  --login-line-strong: #c2cad5;
  --login-accent: #1f3a5f;
  --login-accent-ink: #162b47;
  --login-accent-soft: #dce6f2;
  --login-accent-line: #b3c5db;
  --login-grid: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20'%3E%3Ccircle cx='1' cy='1' r='1' fill='%231f3a5f' fill-opacity='0.10'/%3E%3C/svg%3E");

  --bg: var(--login-canvas);
  --surface: var(--login-surface);
  --surface-2: var(--login-surface-2);
  --ink: var(--login-ink);
  --ink-2: var(--login-ink-2);
  --muted: var(--login-muted);
  --line: var(--login-line);
  --line-strong: var(--login-line-strong);
  --accent: var(--login-accent);
  --accent-ink: var(--login-accent-ink);
  --accent-soft: var(--login-accent-soft);
  --accent-line: var(--login-accent-line);
  --canvas-grid: var(--login-grid);

  /* Element Plus 主题变量：仅在登录页内覆盖为墨蓝，校验/错误仍沿用红色 */
  --el-color-primary: #1f3a5f;
  --el-color-primary-light-3: #5f7692;
  --el-color-primary-light-5: #7f92aa;
  --el-color-primary-light-7: #bfc9d7;
  --el-color-primary-light-8: #d8dee7;
  --el-color-primary-light-9: #edf1f6;
  --el-color-primary-dark-2: #162b47;
  --el-color-warning: #9a5b13;
  --el-color-danger: #b42318;
  --el-color-error: #b42318;
  --el-text-color-primary: #14181d;
  --el-text-color-regular: #3e4753;
  --el-text-color-secondary: #434d5a;
  --el-text-color-placeholder: #657080;
  --el-border-color: #c2cad5;
  --el-border-color-light: #dce1e8;
  --el-border-color-lighter: #e6eaf0;
  --el-border-color-extra-light: #eff2f6;
  --el-fill-color: #eef1f5;
  --el-fill-color-light: #f3f5f8;
  --el-fill-color-lighter: #f7f9fb;
  --el-fill-color-blank: #fcfcfb;
  --el-bg-color: #fcfcfb;
  --el-bg-color-page: #e8ebf0;

  position: relative;
  min-height: 100vh;
  padding: 24px;
  background: var(--bg);
  display: flex;
  overflow: hidden;
}

/* 流动背景：墨蓝丝带 Canvas，位于所有内容之下 */
.flow-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  pointer-events: none;
  z-index: 0;
}

/* 画布点阵缓慢漂移：整层 transform，单周期位移 20px 无缝衔接 */
.bg-drift {
  position: absolute;
  inset: -40px;
  background-image: var(--canvas-grid);
  background-size: 20px 20px;
  pointer-events: none;
  z-index: 1;
  will-change: transform;
  animation: gridDrift 14s linear infinite;
}

@keyframes gridDrift {
  from { transform: translate3d(0, 0, 0); }
  to { transform: translate3d(20px, 20px, 0); }
}

.login-shell {
  position: relative;
  z-index: 2;
  margin: auto;
  width: 1040px;
  max-width: 100%;
  background: transparent;
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  display: flex;
  overflow: hidden;
}

/* ---------- 左侧：品牌 + 动态工作台（半透明面板，透出底层流动墨带；0.60 不透明度保证小字 AA 对比度） ---------- */
.login-left {
  position: relative;
  flex: 1.08;
  min-width: 0;
  padding: 40px 44px 42px;
  background: rgba(243, 245, 248, 0.60);
  border-right: 1px solid var(--line);
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.brand-head {
  display: flex;
  align-items: center;
  gap: 10px;
  animation: riseIn 0.55s cubic-bezier(0.22, 0.8, 0.3, 1) 40ms both;
}

.brand-mark {
  width: 30px;
  height: 30px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--accent);
  background: var(--accent-soft);
  border: 1px solid var(--accent-line);
  border-radius: var(--radius-sm);
  flex-shrink: 0;
}

.brand-name {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  line-height: 1.3;
  letter-spacing: 0.01em;
  color: var(--ink);
}

.hero-copy {
  margin-top: 26px;
}

.hero-eyebrow {
  margin: 0 0 10px;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: 0.16em;
  color: var(--accent);
  animation: riseIn 0.5s cubic-bezier(0.22, 0.8, 0.3, 1) 120ms both;
}

.hero-title {
  margin: 0;
  font-size: 28px;
  font-weight: 600;
  line-height: 1.38;
  letter-spacing: 0.005em;
  color: var(--ink);
}

.title-line {
  display: block;
  overflow: hidden;
  padding-bottom: 2px;
  margin-bottom: -2px;
}

.title-inner {
  display: inline-block;
  animation: maskUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) 160ms both;
}

.title-inner.is-late {
  animation-delay: 260ms;
}

.title-accent {
  color: var(--accent);
  background: var(--accent-soft);
  padding: 0 3px;
  margin: 0 -1px;
  border-radius: 3px;
}

.brand-desc {
  margin: 12px 0 22px;
  font-size: 13px;
  line-height: 1.7;
  color: var(--muted);
  animation: riseIn 0.55s cubic-bezier(0.22, 0.8, 0.3, 1) 380ms both;
}

/* 工作台预览：Specimen Plate 括号细线 + Warm Folio 纸页 + Harbor Rail 节点 */
.workspace {
  position: relative;
  padding: 14px 0 0;
  border-top: 1px solid var(--line-strong);
  border-bottom: 1px solid var(--line-strong);
  animation: riseIn 0.65s cubic-bezier(0.22, 0.8, 0.3, 1) 480ms both;
}

.workspace::before,
.workspace::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  height: 6px;
  border-left: 1px solid var(--line-strong);
  border-right: 1px solid var(--line-strong);
  pointer-events: none;
}

.workspace::before { top: 0; }
.workspace::after { bottom: 0; }

.workspace-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
  padding: 0 1px;
}

.ws-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--ink-2);
}

.ws-dot {
  width: 5px;
  height: 5px;
  background: var(--accent);
  flex-shrink: 0;
}

.ws-count {
  font-family: var(--font-mono);
  font-size: 10.5px;
  letter-spacing: 0.04em;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.workspace-main {
  display: flex;
  align-items: flex-start;
  gap: 18px;
}

/* 纸页简历：叠放两层幽灵纸 */
.folio {
  position: relative;
  flex: 0 0 170px;
  padding-bottom: 10px;
}

.folio::before,
.folio::after {
  content: '';
  position: absolute;
  height: 12px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 5px;
}

.folio::before {
  left: 8px;
  right: 8px;
  bottom: 5px;
  z-index: 1;
}

.folio::after {
  left: 16px;
  right: 16px;
  bottom: 0;
  z-index: 0;
}

.folio-sheet {
  position: relative;
  z-index: 2;
  background: var(--surface);
  border: 1px solid var(--line-strong);
  border-radius: 6px;
  padding: 11px 12px 13px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(20, 24, 29, 0.06);
}

.folio-head {
  display: flex;
  align-items: center;
  gap: 7px;
}

.folio-avatar {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--accent-soft);
  border: 1px solid var(--accent-line);
  flex-shrink: 0;
}

.folio-id {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.folio-bar {
  display: block;
  height: 3px;
  border-radius: 1px;
  background: var(--line-strong);
}

.folio-bar.is-strong {
  height: 4px;
  background: var(--ink-2);
  opacity: 0.55;
}

.folio-chip {
  font-family: var(--font-mono);
  font-size: 8.5px;
  line-height: 1;
  letter-spacing: 0.04em;
  color: var(--muted);
  background: var(--surface-2);
  border: 1px solid var(--line);
  border-radius: 2px;
  padding: 2px 4px;
  flex-shrink: 0;
}

.folio-rule {
  height: 1px;
  background: var(--line);
  margin: 9px 0 9px;
}

.folio-lines {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-left: 7px;
}

.folio-line {
  position: relative;
  display: block;
  height: 4px;
  border-radius: 1px;
  background: var(--line);
  transition: background-color 0.35s ease;
}

.folio-line.is-head {
  height: 5px;
  background: var(--line-strong);
  margin-top: 2px;
}

.folio-line.is-lit {
  background: var(--accent-line);
}

.folio-line.is-head.is-lit {
  background: var(--accent-line);
}

.folio-line.is-marked {
  background: var(--accent-line);
}

.folio-line.is-marked::before {
  content: '';
  position: absolute;
  left: -7px;
  top: -1px;
  width: 2px;
  height: 6px;
  background: var(--accent);
  transform-origin: top;
  animation: markIn 0.3s cubic-bezier(0.22, 0.8, 0.3, 1) both;
}

.folio-line.is-head.is-marked::before {
  height: 7px;
}

/* 扫描线：1px 墨蓝细线 + 左侧刻度块 */
.scan-line {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  height: 1px;
  background: var(--accent);
  opacity: var(--scan-o, 0);
  transform: translate3d(0, var(--scan-y, 0px), 0);
  will-change: transform, opacity;
  pointer-events: none;
}

.scan-line::before {
  content: '';
  position: absolute;
  left: 0;
  top: -2px;
  width: 3px;
  height: 5px;
  background: var(--accent);
}

/* 右侧：评分环 + 步骤轨道 */
.rail {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.score-block {
  display: flex;
  align-items: center;
  gap: 11px;
}

.score-ring {
  position: relative;
  width: 56px;
  height: 56px;
  flex: 0 0 56px;
}

.score-ring svg {
  display: block;
  width: 56px;
  height: 56px;
}

.ring-track,
.ring-value {
  fill: none;
  stroke-width: 4.5;
}

.ring-track {
  stroke: var(--line-strong);
}

.ring-value {
  stroke: var(--accent);
  stroke-linecap: round;
  stroke-dasharray: 169.65;
  stroke-dashoffset: var(--ring-offset, 169.65);
  transform: rotate(-90deg);
  transform-origin: 32px 32px;
}

.score-num {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  font-weight: 600;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
}

.score-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.score-label {
  font-size: 13px;
  font-weight: 600;
  line-height: 1.3;
  color: var(--ink);
}

.score-sub {
  font-size: 11px;
  line-height: 1.4;
  color: var(--muted);
}

.steps {
  position: relative;
  list-style: none;
  margin: 0;
  padding: 0;
}

.steps::before,
.steps::after {
  content: '';
  position: absolute;
  left: 8px;
  top: 11.5px;
  bottom: 28.5px;
  width: 1px;
}

.steps::before {
  background: var(--line-strong);
}

.steps::after {
  background: repeating-linear-gradient(
    to bottom,
    var(--accent) 0 8px,
    var(--accent-line) 8px 12px
  );
  background-size: 100% 12px;
  animation: railFlow 1.4s linear infinite;
  transform-origin: top;
  transform: scaleY(var(--rail-p, 0));
  transition: transform 0.55s cubic-bezier(0.22, 0.8, 0.3, 1);
}

/* 已完成轨道上的墨点向下流动 */
@keyframes railFlow {
  from { background-position: 0 0; }
  to { background-position: 0 12px; }
}

.step {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 3px 0;
  animation: riseIn 0.45s cubic-bezier(0.22, 0.8, 0.3, 1) both;
  animation-delay: calc(600ms + var(--step-i, 0) * 70ms);
}

.step-node {
  position: relative;
  z-index: 1;
  width: 17px;
  height: 17px;
  flex: 0 0 17px;
  border-radius: 50%;
  border: 1.5px solid var(--line-strong);
  background: var(--surface-2);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  transition: background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease;
}

.step.is-done .step-node {
  background: var(--accent);
  border-color: var(--accent);
}

.step.is-active .step-node {
  border-color: var(--accent);
  background: var(--surface);
  box-shadow: 0 0 0 3px var(--accent-soft);
}

.step.is-active .step-node::after {
  content: '';
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--accent);
}

/* 当前节点向外扩散的墨圈，与背景墨带呼应 */
.step.is-active .step-node::before {
  content: '';
  position: absolute;
  inset: -3px;
  border-radius: 50%;
  border: 1px solid var(--accent);
  opacity: 0;
  pointer-events: none;
  animation: nodePulse 2.4s cubic-bezier(0.22, 0.8, 0.3, 1) infinite;
}

@keyframes nodePulse {
  0% { transform: scale(0.86); opacity: 0.42; }
  70% { transform: scale(1.95); opacity: 0; }
  100% { transform: scale(1.95); opacity: 0; }
}

.step-text {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.step-name {
  font-size: 12.5px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--muted);
  transition: color 0.3s ease;
}

.step-desc {
  font-size: 11px;
  line-height: 1.45;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.step.is-active .step-name,
.step.is-done .step-name {
  color: var(--ink);
}

.step.is-active .step-name {
  font-weight: 600;
}

/* 底部控制台行：当前阶段打字机 */
.workspace-foot {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  margin-top: 12px;
  padding-top: 9px;
  border-top: 1px solid var(--line);
  min-height: 33px;
}

.console-mark {
  font-family: var(--font-mono);
  font-size: 12px;
  line-height: 1.6;
  color: var(--accent);
  flex-shrink: 0;
}

.console-line {
  min-width: 0;
  font-family: var(--font-mono);
  font-size: 11px;
  line-height: 1.6;
  color: var(--ink-2);
  letter-spacing: 0.01em;
  font-variant-numeric: tabular-nums;
}

.console-caret {
  display: inline-block;
  width: 6px;
  height: 11px;
  margin-left: 2px;
  vertical-align: -1px;
  background: var(--accent);
  animation: caretBlink 0.9s steps(1) infinite;
}

/* ---------- 右侧：登录 / 注册卡片 ---------- */
.login-right {
  flex: 0.92;
  min-width: 0;
  padding: 44px;
  background: var(--surface);
  display: flex;
  align-items: center;
  justify-content: center;
}

.login-form-wrapper {
  width: 100%;
  max-width: 360px;
  animation: riseIn 0.5s cubic-bezier(0.22, 0.8, 0.3, 1) 200ms both;
}

.login-tabs {
  margin-bottom: 0;
}

:deep(.el-tabs__header) {
  margin: 0 0 4px;
}

:deep(.el-tabs__nav-wrap::after) {
  height: 1px;
  background: var(--line);
}

:deep(.el-tabs__item) {
  font-size: 14px;
  font-weight: 400;
  padding: 0 16px;
  height: 44px;
  line-height: 44px;
  color: var(--muted);
  transition: color 0.18s ease;
}

:deep(.el-tabs__item:hover) {
  color: var(--ink-2);
}

:deep(.el-tabs__item.is-active) {
  color: var(--ink);
  font-weight: 600;
}

:deep(.el-tabs__active-bar) {
  background: var(--accent);
  height: 2px;
}

.login-form {
  margin-top: 22px;
  animation: formIn 0.34s cubic-bezier(0.22, 0.8, 0.3, 1) both;
}

:deep(.el-input__wrapper) {
  border-radius: var(--radius-sm);
}

/* 浏览器自动填充时保持登录页冷白面板配色，避免默认蓝底盖住文字 */
:deep(.el-input__inner:-webkit-autofill),
:deep(.el-input__inner:-webkit-autofill:hover),
:deep(.el-input__inner:-webkit-autofill:focus) {
  -webkit-text-fill-color: var(--ink);
  caret-color: var(--ink);
  box-shadow: 0 0 0 1000px var(--surface) inset;
  transition: background-color 9999s ease-out 0s;
}

.submit-btn {
  width: 100%;
  height: 44px;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.02em;
  transition: transform 0.18s cubic-bezier(0.22, 0.8, 0.3, 1), background-color 0.15s ease,
    border-color 0.15s ease, color 0.15s ease;
}

.submit-btn:not(.is-loading):not(.is-disabled):hover {
  transform: translateY(-1px);
}

.submit-btn:not(.is-loading):not(.is-disabled):active {
  transform: translateY(0) scale(0.992);
  transition-duration: 0.08s;
}

.code-input {
  display: flex;
  gap: 10px;
  width: 100%;
}

.code-input .el-input {
  flex: 1;
  min-width: 0;
}

.code-btn {
  min-width: 116px;
  font-variant-numeric: tabular-nums;
}

.form-switch {
  margin: 16px 0 0;
  text-align: center;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--muted);
}

.switch-text {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.switch-link {
  padding: 0 2px;
  background: none;
  border: none;
  border-radius: 3px;
  color: var(--accent);
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.6;
  cursor: pointer;
}

.switch-link:hover {
  color: var(--accent-ink);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.switch-enter-active,
.switch-leave-active {
  transition: opacity 0.16s ease, transform 0.16s ease;
}

.switch-enter-from {
  opacity: 0;
  transform: translateY(3px);
}

.switch-leave-to {
  opacity: 0;
  transform: translateY(-3px);
}

.verify-body {
  padding: 4px 0;
}

.verify-tip {
  margin: 0 0 16px;
  color: var(--ink-2);
  font-size: 13px;
  line-height: 1.6;
}

/* ---------- 动效关键帧 ---------- */
@keyframes riseIn {
  from {
    opacity: 0;
    transform: translate3d(0, 14px, 0);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}

@keyframes maskUp {
  from { transform: translate3d(0, 112%, 0); }
  to { transform: translate3d(0, 0, 0); }
}

@keyframes formIn {
  from {
    opacity: 0;
    transform: translate3d(0, 6px, 0);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}

@keyframes markIn {
  from { transform: scaleY(0); }
  to { transform: scaleY(1); }
}

@keyframes caretBlink {
  0%, 55% { opacity: 1; }
  56%, 100% { opacity: 0; }
}

/* ---------- 窄屏：隐藏动态预览，保留简洁品牌头与表单 ---------- */
@media (max-width: 900px) {
  .login-shell {
    flex-direction: column;
    width: 560px;
  }
  .login-left {
    flex: none;
    padding: 26px 26px 24px;
    border-right: none;
    border-bottom: 1px solid var(--line);
  }
  .brand-mark {
    width: 27px;
    height: 27px;
  }
  .brand-name {
    font-size: 18px;
  }
  .hero-copy {
    margin-top: 16px;
  }
  .hero-eyebrow {
    margin-bottom: 6px;
    font-size: 10.5px;
  }
  .hero-title {
    font-size: 22px;
    line-height: 1.4;
  }
  .brand-desc {
    margin-bottom: 0;
  }
  .workspace {
    display: none;
  }
  .login-right {
    padding: 26px 26px 30px;
  }
  .login-form-wrapper {
    max-width: none;
  }
}

@media (max-width: 560px) {
  .login-page {
    padding: 12px;
  }
  .login-shell {
    width: 100%;
  }
  .login-left {
    padding: 22px 20px 20px;
  }
  .login-right {
    padding: 20px 20px 24px;
  }
  .hero-title {
    font-size: 20px;
  }
  .brand-desc {
    font-size: 12.5px;
    line-height: 1.65;
  }
}

/* ---------- 减少动态效果：全部静止在完成态 ---------- */
@media (prefers-reduced-motion: reduce) {
  .bg-drift,
  .brand-head,
  .hero-eyebrow,
  .title-inner,
  .brand-desc,
  .workspace,
  .step,
  .login-form-wrapper,
  .login-form,
  .console-caret,
  .folio-line.is-marked::before,
  .switch-enter-active,
  .switch-leave-active,
  .steps::after,
  .step.is-active .step-node::before {
    animation: none !important;
    transition: none !important;
  }
  .steps::after {
    background: var(--accent) !important;
  }
  .step.is-active .step-node::before {
    display: none;
  }
  .title-inner {
    transform: none !important;
    opacity: 1 !important;
  }
  .login-form,
  .login-form-wrapper,
  .brand-head,
  .hero-eyebrow,
  .brand-desc,
  .workspace,
  .step {
    opacity: 1 !important;
    transform: none !important;
  }
  .bg-drift {
    transform: none !important;
  }
  .steps::after {
    transition: none !important;
  }
}
</style>
