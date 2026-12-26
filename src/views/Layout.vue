<template>
  <el-container class="app-shell">
    <!-- 侧边栏 -->
    <el-aside width="228px" class="aside">
      <div class="logo">
        <el-icon :size="20" class="logo-icon"><Postcard /></el-icon>
        <span class="logo-text">职达 Agent</span>
      </div>

      <div class="user-panel">
        <div class="avatar avatar-sm">{{ avatarText }}</div>
        <span class="user-panel-name">{{ userStore.username || '用户' }}</span>
      </div>

      <div ref="menuStageRef" class="menu-stage">
        <span
          class="menu-indicator"
          :class="{ 'is-visible': indicatorVisible }"
          :style="indicatorStyle"
          aria-hidden="true"
        ></span>
        <el-scrollbar class="menu-scrollbar">
          <el-menu
            :default-active="route.path"
            router
            background-color="transparent"
            text-color="#3E4753"
            active-text-color="#1F3A5F"
          >
            <div class="menu-group-label">概览</div>
            <el-menu-item index="/dashboard">
              <el-icon><Odometer /></el-icon>
              <span>仪表盘</span>
            </el-menu-item>

            <div class="menu-group-label">简历</div>
            <el-menu-item index="/resume/upload">
              <el-icon><Upload /></el-icon>
              <span>上传简历</span>
            </el-menu-item>
            <el-menu-item index="/resume">
              <el-icon><List /></el-icon>
              <span>简历列表</span>
            </el-menu-item>
            <el-menu-item index="/resume/scores">
              <el-icon><TrendCharts /></el-icon>
              <span>评分总览</span>
            </el-menu-item>

            <div class="menu-group-label">面试</div>
            <el-menu-item index="/interview/create">
              <el-icon><Plus /></el-icon>
              <span>创建面试</span>
            </el-menu-item>
            <el-menu-item index="/interview">
              <el-icon><ChatDotSquare /></el-icon>
              <span>面试记录</span>
            </el-menu-item>
            <el-menu-item index="/interview/reports">
              <el-icon><DocumentChecked /></el-icon>
              <span>评估报告</span>
            </el-menu-item>
            <el-menu-item index="/ai-helper">
              <el-icon><MagicStick /></el-icon>
              <span>AI面试助手</span>
            </el-menu-item>

            <div class="menu-group-label">资料</div>
            <el-menu-item index="/knowledge">
              <el-icon><Notebook /></el-icon>
              <span>知识库</span>
            </el-menu-item>

            <div class="menu-group-label">数据</div>
            <el-menu-item index="/analytics">
              <el-icon><DataAnalysis /></el-icon>
              <span>数据分析</span>
            </el-menu-item>

            <div class="menu-group-label">我的</div>
            <el-menu-item index="/profile">
              <el-icon><User /></el-icon>
              <span>个人中心</span>
            </el-menu-item>
            <el-menu-item index="/account/security">
              <el-icon><Lock /></el-icon>
              <span>账号安全</span>
            </el-menu-item>

            <template v-if="isAdmin">
              <div class="menu-group-label">系统管理</div>
              <el-menu-item index="/admin/ai-models">
                <el-icon><Cpu /></el-icon>
                <span>AI 模型配置</span>
              </el-menu-item>
            </template>
          </el-menu>
        </el-scrollbar>
      </div>

      <div class="sidebar-footer">
        <el-button text class="logout-btn" @click="handleLogout">
          <el-icon><SwitchButton /></el-icon>
          <span>退出登录</span>
        </el-button>
      </div>
    </el-aside>

    <!-- 主内容区 -->
    <el-container class="main-wrap">
      <!-- 蓝图数据平面背景：技术网格 + 坐标刻度 + 雷达 + 星座连线 + 粒子风场（位于内容之下，不拦截指针） -->
      <div class="plane-backdrop" aria-hidden="true">
        <div class="plane-grid"></div>
        <canvas ref="planeCanvasRef" class="plane-canvas" aria-hidden="true"></canvas>
      </div>

      <el-header class="header">
        <div class="header-left">
          <el-breadcrumb separator="/">
            <el-breadcrumb-item :to="{ path: '/dashboard' }">首页</el-breadcrumb-item>
            <el-breadcrumb-item v-if="route.path !== '/dashboard'">
              {{ breadcrumbName }}
            </el-breadcrumb-item>
          </el-breadcrumb>
        </div>
        <div class="header-right">
          <el-tooltip content="刷新页面" placement="bottom">
            <el-button text class="icon-btn" @click="handleRefresh">
              <el-icon><Refresh /></el-icon>
            </el-button>
          </el-tooltip>
          <el-dropdown @command="handleCommand" trigger="click">
            <div class="user-dropdown">
              <div class="avatar avatar-xs">{{ avatarText }}</div>
              <span class="user-name">{{ userStore.username || '用户' }}</span>
              <el-icon :size="12"><ArrowDown /></el-icon>
            </div>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="/profile">
                  <el-icon><User /></el-icon>个人中心
                </el-dropdown-item>
                <el-dropdown-item command="/account/security">
                  <el-icon><Lock /></el-icon>账号安全
                </el-dropdown-item>
                <el-dropdown-item divided command="logout">
                  <el-icon><SwitchButton /></el-icon>退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>
      <el-main class="main-content">
        <router-view v-slot="{ Component, route: viewRoute }">
          <transition name="page" mode="out-in">
            <component :is="Component" :key="viewRoute.path" />
          </transition>
        </router-view>
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { computed, ref, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '../store/user'
import { useAiHelperStore } from '../store/aiHelper'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const aiHelperStore = useAiHelperStore()

const avatarText = computed(() => (userStore.username || '用').slice(0, 1).toUpperCase())
const isAdmin = computed(() => userStore.userInfo?.role === 'ADMIN')

const breadcrumbName = computed(() => {
  const map = {
    '/dashboard': '仪表盘',
    '/resume/upload': '上传简历',
    '/resume': '简历列表',
    '/resume/scores': '评分总览',
    '/interview/create': '创建面试',
    '/interview': '面试记录',
    '/interview/reports': '评估报告',
    '/ai-helper': 'AI面试助手',
    '/knowledge': '知识库',
    '/analytics': '数据分析',
    '/profile': '个人中心',
    '/account/security': '账号安全',
    '/admin/ai-models': '系统管理 / AI 模型配置'
  }
  return map[route.path] || ''
})

async function handleCommand(command) {
  if (command === 'logout') {
    await userStore.logout()
    aiHelperStore.clearMessages()
    router.push('/login')
  } else if (command.startsWith('/')) {
    router.push(command)
  }
}

async function handleLogout() {
  await userStore.logout()
  aiHelperStore.clearMessages()
  router.push('/login')
}

function handleRefresh() {
  window.location.reload()
}

/* ---------- 侧边栏激活指示条：随路由在菜单项之间滑动 ---------- */
const menuStageRef = ref(null)
const indicatorY = ref(0)
const indicatorH = ref(0)
const indicatorVisible = ref(false)
const indicatorStyle = computed(() => ({
  height: `${indicatorH.value}px`,
  transform: `translate3d(0, ${indicatorY.value}px, 0)`
}))

let indicatorRaf = 0
let menuResizeObserver = null

function measureIndicator() {
  const stage = menuStageRef.value
  if (!stage) return
  const active = stage.querySelector('.el-menu-item.is-active')
  if (!active) {
    indicatorVisible.value = false
    return
  }
  const stageRect = stage.getBoundingClientRect()
  const rect = active.getBoundingClientRect()
  const visible = rect.height > 0 && rect.bottom > stageRect.top && rect.top < stageRect.bottom
  indicatorH.value = Math.max(0, Math.round(rect.height - 10))
  indicatorY.value = Math.round(rect.top - stageRect.top + 5)
  indicatorVisible.value = visible
}

function scheduleIndicator() {
  if (indicatorRaf) return
  indicatorRaf = requestAnimationFrame(() => {
    indicatorRaf = 0
    measureIndicator()
  })
}

function onMenuScroll() {
  scheduleIndicator()
}

watch(
  () => route.path,
  () => {
    nextTick(() => {
      measureIndicator()
      // 路由切换后菜单可能滚动到激活项，下一帧再校准一次
      requestAnimationFrame(measureIndicator)
    })
  }
)

/* ---------- 登录后蓝图数据平面：单时钟 rAF，Canvas 2D，低透明度衬底 ---------- */
// 与登录页的墨蓝丝带不同：这里是正交技术网格 + 稀疏星座连线 + 雷达扫描扇面 + 粒子风场 + 坐标刻度。
const planeCanvasRef = ref(null)
const PLANE_STATIC_T = 3.4
const PLANE_TAU = Math.PI * 2
const WIND_K1 = PLANE_TAU / 520
const WIND_K2 = PLANE_TAU / 760
const WIND_SPEED = 44
const WIND_MARGIN = 24
const WIND_FADE = 44
const WIND_ALPHA_LEVELS = 26
const WIND_ALPHA_MAX = 0.25
const windColorCache = Array.from({ length: WIND_ALPHA_LEVELS }, (_, i) =>
  `rgba(31,58,95,${((i / (WIND_ALPHA_LEVELS - 1)) * WIND_ALPHA_MAX).toFixed(2)})`
)
const plane = {
  ctx: null,
  w: 0,
  h: 0,
  dpr: 1,
  lastT: PLANE_STATIC_T,
  nodes: [],
  links: [],
  pulses: [],
  wind: []
}

function planeRng(seed) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

function buildPlaneGraph() {
  const rng = planeRng(20261222)
  const nodes = []
  const skip = new Set(['0-0', '0-5', '1-4', '2-1', '3-1', '3-5'])
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 6; c++) {
      if (skip.has(`${r}-${c}`)) continue
      nodes.push({
        x: 0.07 + (c / 5) * 0.86 + (rng() - 0.5) * 0.045,
        y: 0.11 + (r / 3) * 0.78 + (rng() - 0.5) * 0.05,
        size: 1.2 + rng() * 1.1,
        phase: rng(),
        speed: 0.35 + rng() * 0.5
      })
    }
  }
  plane.nodes = nodes

  // 每个节点连向最近的 1-2 个邻居，去重后形成稀疏星座网
  const edgeSet = new Map()
  for (let i = 0; i < nodes.length; i++) {
    const dists = []
    for (let j = 0; j < nodes.length; j++) {
      if (i === j) continue
      const dx = nodes[i].x - nodes[j].x
      const dy = (nodes[i].y - nodes[j].y) * 0.62
      dists.push({ j, d: Math.hypot(dx, dy) })
    }
    dists.sort((a, b) => a.d - b.d)
    const take = i % 2 === 0 ? 2 : 1
    for (let k = 0; k < take; k++) {
      const j = dists[k].j
      const key = i < j ? `${i}-${j}` : `${j}-${i}`
      if (!edgeSet.has(key) && dists[k].d < 0.30) {
        edgeSet.set(key, { a: Math.min(i, j), b: Math.max(i, j) })
      }
    }
  }
  const links = Array.from(edgeSet.values())
  plane.links = links

  // 少量信号点沿连线匀速移动，制造"数据在平面上流动"的观感
  const pulses = []
  const pulseCount = links.length ? 5 : 0
  for (let i = 0; i < pulseCount; i++) {
    const link = links[Math.floor((i + 0.5) / pulseCount * links.length) % links.length]
    pulses.push({
      link,
      period: 5.5 + rng() * 3.5,
      offset: rng(),
      dir: i % 2 === 0 ? 1 : -1,
      size: 1.4 + rng() * 0.6
    })
  }
  plane.pulses = pulses
}

// 粒子风场：低频分层正弦流场 + 坐标缓慢旋转，流线方向随时间轻缓改变。
// 写入共享的 windVec，热路径零分配。
const windVec = { x: 0, y: 0 }
function windField(x, y, t, out) {
  const ang = t * 0.045
  const ca = Math.cos(ang)
  const sa = Math.sin(ang)
  const rx = x * ca - y * sa
  const ry = x * sa + y * ca
  const u =
    Math.sin(ry * WIND_K1 + t * 0.21) +
    0.55 * Math.sin((rx + ry) * WIND_K2 - t * 0.16 + 1.3)
  const v =
    Math.cos(rx * WIND_K2 - t * 0.18) +
    0.55 * Math.sin((rx - ry) * WIND_K1 + t * 0.24 + 0.6)
  out.x = u * WIND_SPEED
  out.y = v * WIND_SPEED
}

function windParticleCount(w) {
  if (w < 900) return 40
  if (w < 1200) return 60
  return 76
}

function buildWindParticles() {
  const w = plane.w
  const h = plane.h
  const rng = planeRng(20261224)
  const count = windParticleCount(w)
  const wind = []
  for (let i = 0; i < count; i++) {
    wind.push({
      x: rng() * (w + WIND_MARGIN * 2) - WIND_MARGIN,
      y: rng() * (h + WIND_MARGIN * 2) - WIND_MARGIN,
      speed: 0.78 + rng() * 0.5,
      seed: rng() * 3.2
    })
  }
  plane.wind = wind
}

function resizePlane() {
  const canvas = planeCanvasRef.value
  if (!canvas) return
  const rect = canvas.getBoundingClientRect()
  const w = Math.max(1, Math.round(rect.width))
  const h = Math.max(1, Math.round(rect.height))
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  plane.w = w
  plane.h = h
  plane.dpr = dpr
  canvas.width = Math.round(w * dpr)
  canvas.height = Math.round(h * dpr)
  if (!plane.ctx) plane.ctx = canvas.getContext('2d', { alpha: true })
  if (plane.ctx) {
    plane.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  buildWindParticles()
  renderPlane(plane.lastT, 0)
}

function renderPlane(timeSec, dtSec = 0) {
  const ctx = plane.ctx
  const w = plane.w
  const h = plane.h
  if (!ctx || !w || !h || !plane.nodes.length) return
  plane.lastT = timeSec
  const t = timeSec
  const dt = Math.min(Math.max(dtSec, 0), 0.1)
  const INK = '31,58,95'
  const DEEP = '22,43,71'

  ctx.clearRect(0, 0, w, h)
  ctx.lineCap = 'butt'

  // 1) 坐标刻度：沿内容区上缘与左缘的细刻度（每 48px 短刻度，每 240px 长刻度）
  ctx.lineWidth = 1
  ctx.strokeStyle = `rgba(${INK},0.13)`
  ctx.beginPath()
  const tickY = 10
  for (let x = 24, n = 0; x < w - 12; x += 48, n++) {
    const long = n % 5 === 0
    ctx.moveTo(x + 0.5, tickY)
    ctx.lineTo(x + 0.5, tickY + (long ? 10 : 5))
  }
  const tickX = 10
  for (let y = 24, n = 0; y < h - 12; y += 48, n++) {
    const long = n % 5 === 0
    ctx.moveTo(tickX, y + 0.5)
    ctx.lineTo(tickX + (long ? 10 : 5), y + 0.5)
  }
  ctx.stroke()

  // 2) 雷达扫描：右上角，同心细环 + 旋转扇面拖尾
  const radarR = Math.min(180, Math.max(118, Math.min(w, h) * 0.22))
  const rcx = w - radarR * 0.72 - 16
  const rcy = radarR * 0.72 + 26
  ctx.strokeStyle = `rgba(${INK},0.07)`
  ctx.beginPath()
  for (const k of [0.42, 0.72, 1]) {
    ctx.moveTo(rcx + radarR * k, rcy)
    ctx.arc(rcx, rcy, radarR * k, 0, PLANE_TAU)
  }
  ctx.stroke()
  ctx.strokeStyle = `rgba(${INK},0.05)`
  ctx.beginPath()
  ctx.moveTo(rcx - radarR, rcy)
  ctx.lineTo(rcx + radarR, rcy)
  ctx.moveTo(rcx, rcy - radarR)
  ctx.lineTo(rcx, rcy + radarR)
  ctx.stroke()

  const sweepA = (t / 22) * PLANE_TAU - Math.PI / 2
  const TRAIL = 14
  for (let i = TRAIL; i >= 1; i--) {
    const a = sweepA - i * 0.034
    const fade = (1 - i / (TRAIL + 1))
    ctx.strokeStyle = `rgba(${INK},${(0.05 * fade * fade).toFixed(3)})`
    ctx.beginPath()
    ctx.moveTo(rcx, rcy)
    ctx.lineTo(rcx + Math.cos(a) * radarR, rcy + Math.sin(a) * radarR)
    ctx.stroke()
  }
  ctx.strokeStyle = `rgba(${DEEP},0.15)`
  ctx.beginPath()
  ctx.moveTo(rcx, rcy)
  ctx.lineTo(rcx + Math.cos(sweepA) * radarR, rcy + Math.sin(sweepA) * radarR)
  ctx.stroke()
  ctx.fillStyle = `rgba(${DEEP},0.22)`
  ctx.beginPath()
  ctx.arc(rcx + Math.cos(sweepA) * radarR, rcy + Math.sin(sweepA) * radarR, 1.6, 0, PLANE_TAU)
  ctx.fill()

  // 3) 星座连线 + 节点呼吸脉冲
  const px = (nx) => nx * w
  const py = (ny) => ny * h
  for (let i = 0; i < plane.links.length; i++) {
    const l = plane.links[i]
    const na = plane.nodes[l.a]
    const nb = plane.nodes[l.b]
    const breathe = 0.6 + 0.4 * Math.sin(t * 0.55 + i * 1.7)
    ctx.strokeStyle = `rgba(${INK},${(0.045 + 0.028 * breathe).toFixed(3)})`
    ctx.beginPath()
    ctx.moveTo(px(na.x), py(na.y))
    ctx.lineTo(px(nb.x), py(nb.y))
    ctx.stroke()
  }
  for (let i = 0; i < plane.nodes.length; i++) {
    const n = plane.nodes[i]
    const x = px(n.x)
    const y = py(n.y)
    if (x < -10 || x > w + 10 || y < -10 || y > h + 10) continue
    ctx.fillStyle = `rgba(${DEEP},0.22)`
    ctx.beginPath()
    ctx.arc(x, y, n.size, 0, PLANE_TAU)
    ctx.fill()

    const ph = ((t * n.speed * 0.32 + n.phase) % 1 + 1) % 1
    const ringR = n.size + 1.5 + ph * 8
    ctx.strokeStyle = `rgba(${INK},${(0.15 * (1 - ph) * (1 - ph)).toFixed(3)})`
    ctx.beginPath()
    ctx.arc(x, y, ringR, 0, PLANE_TAU)
    ctx.stroke()
  }

  // 4) 信号点：沿连线滑动并带短拖尾
  for (let i = 0; i < plane.pulses.length; i++) {
    const p = plane.pulses[i]
    const na = plane.nodes[p.link.a]
    const nb = plane.nodes[p.link.b]
    const raw = ((t / p.period + p.offset) % 1 + 1) % 1
    const pr = p.dir > 0 ? raw : 1 - raw
    const prev = Math.max(0, Math.min(1, pr - (p.dir > 0 ? 0.055 : -0.055)))
    const x1 = px(na.x + (nb.x - na.x) * pr)
    const y1 = py(na.y + (nb.y - na.y) * pr)
    const x0 = px(na.x + (nb.x - na.x) * prev)
    const y0 = py(na.y + (nb.y - na.y) * prev)
    ctx.strokeStyle = `rgba(${INK},0.26)`
    ctx.lineWidth = 1.1
    ctx.beginPath()
    ctx.moveTo(x0, y0)
    ctx.lineTo(x1, y1)
    ctx.stroke()
    ctx.lineWidth = 1
    ctx.fillStyle = `rgba(${DEEP},0.36)`
    ctx.beginPath()
    ctx.arc(x1, y1, p.size, 0, PLANE_TAU)
    ctx.fill()
  }

  // 5) 粒子风场：细短曲线风痕沿缓慢旋转的分层正弦流场漂移，边缘淡出 + 环绕重生
  const wind = plane.wind
  if (dt > 0) {
    for (let i = 0; i < wind.length; i++) {
      const p = wind[i]
      windField(p.x + p.seed * 37, p.y + p.seed * 53, t, windVec)
      p.x += windVec.x * p.speed * dt
      p.y += windVec.y * p.speed * dt
      if (p.x < -WIND_MARGIN) p.x += w + WIND_MARGIN * 2
      else if (p.x > w + WIND_MARGIN) p.x -= w + WIND_MARGIN * 2
      if (p.y < -WIND_MARGIN) p.y += h + WIND_MARGIN * 2
      else if (p.y > h + WIND_MARGIN) p.y -= h + WIND_MARGIN * 2
    }
  }
  ctx.lineWidth = 1
  ctx.lineCap = 'round'
  for (let i = 0; i < wind.length; i++) {
    const p = wind[i]
    // 四周 44px 淡出，避免环绕重生时突兀
    const fx = Math.min(1, Math.min(p.x + WIND_MARGIN, w + WIND_MARGIN - p.x) / WIND_FADE)
    const fy = Math.min(1, Math.min(p.y + WIND_MARGIN, h + WIND_MARGIN - p.y) / WIND_FADE)
    const edge = fx <= 0 || fy <= 0 ? 0 : fx * fy
    if (edge <= 0.04) continue

    const ox = p.x + p.seed * 37
    const oy = p.y + p.seed * 53
    windField(ox, oy, t, windVec)
    const vx = windVec.x
    const vy = windVec.y
    const speed = Math.hypot(vx, vy) * p.speed
    if (speed < 1) continue
    const ux = vx / speed
    const uy = vy / speed
    const norm = Math.min(1, Math.max(0, (speed - 14) / 82))
    const len = 6 + 12 * norm
    const tailX = p.x - ux * len
    const tailY = p.y - uy * len
    windField(tailX + p.seed * 37, tailY + p.seed * 53, t, windVec)
    const tSpeed = Math.hypot(windVec.x, windVec.y) || 1
    const ctrlX = tailX + (windVec.x / tSpeed) * len * 0.58
    const ctrlY = tailY + (windVec.y / tSpeed) * len * 0.58

    const level = Math.round(
      (Math.min(1, Math.max(0, 0.10 + 0.14 * norm) * edge) / WIND_ALPHA_MAX) *
        (WIND_ALPHA_LEVELS - 1)
    )
    ctx.strokeStyle = windColorCache[level]
    ctx.beginPath()
    ctx.moveTo(tailX, tailY)
    ctx.quadraticCurveTo(ctrlX, ctrlY, p.x, p.y)
    ctx.stroke()
  }
  ctx.lineCap = 'butt'
}

let planeRaf = 0
let planeLastTs = 0
let planeClock = 0
let planeMotion = null
let planeResizeObserver = null
let planeDisposed = false

function planeTick(now) {
  if (planeDisposed) return
  if (!planeLastTs) planeLastTs = now
  const dt = Math.min(now - planeLastTs, 100)
  planeLastTs = now
  planeClock += dt
  renderPlane(planeClock / 1000, dt / 1000)
  planeRaf = requestAnimationFrame(planeTick)
}

function startPlane() {
  if (planeRaf || planeDisposed || document.hidden) return
  if (planeMotion && planeMotion.matches) return
  planeLastTs = 0
  planeRaf = requestAnimationFrame(planeTick)
}

function stopPlane() {
  if (planeRaf) cancelAnimationFrame(planeRaf)
  planeRaf = 0
  planeLastTs = 0
}

function onPlaneVisibility() {
  if (document.hidden) {
    stopPlane()
  } else {
    startPlane()
  }
}

function onPlaneMotionChange() {
  if (!planeMotion) return
  if (planeMotion.matches) {
    stopPlane()
    renderPlane(PLANE_STATIC_T, 0)
  } else {
    startPlane()
  }
}

function onPlaneResize() {
  resizePlane()
}

onMounted(() => {
  // 侧边栏指示条
  measureIndicator()
  requestAnimationFrame(() => {
    measureIndicator()
  })
  if (menuStageRef.value) {
    menuStageRef.value.addEventListener('scroll', onMenuScroll, true)
    if (typeof ResizeObserver !== 'undefined') {
      menuResizeObserver = new ResizeObserver(scheduleIndicator)
      menuResizeObserver.observe(menuStageRef.value)
    }
  }

  // 蓝图背景
  buildPlaneGraph()
  resizePlane()
  planeMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  if (typeof ResizeObserver !== 'undefined' && planeCanvasRef.value) {
    planeResizeObserver = new ResizeObserver(onPlaneResize)
    planeResizeObserver.observe(planeCanvasRef.value)
  }
  window.addEventListener('resize', onPlaneResize)
  document.addEventListener('visibilitychange', onPlaneVisibility)
  if (planeMotion.addEventListener) {
    planeMotion.addEventListener('change', onPlaneMotionChange)
  } else if (planeMotion.addListener) {
    planeMotion.addListener(onPlaneMotionChange)
  }
  if (planeMotion.matches) {
    renderPlane(PLANE_STATIC_T, 0)
  } else if (!document.hidden) {
    startPlane()
  }
})

onBeforeUnmount(() => {
  planeDisposed = true
  stopPlane()
  if (indicatorRaf) {
    cancelAnimationFrame(indicatorRaf)
    indicatorRaf = 0
  }
  if (menuStageRef.value) {
    menuStageRef.value.removeEventListener('scroll', onMenuScroll, true)
  }
  if (menuResizeObserver) {
    menuResizeObserver.disconnect()
    menuResizeObserver = null
  }
  if (planeResizeObserver) {
    planeResizeObserver.disconnect()
    planeResizeObserver = null
  }
  window.removeEventListener('resize', onPlaneResize)
  document.removeEventListener('visibilitychange', onPlaneVisibility)
  if (planeMotion) {
    if (planeMotion.removeEventListener) {
      planeMotion.removeEventListener('change', onPlaneMotionChange)
    } else if (planeMotion.removeListener) {
      planeMotion.removeListener(onPlaneMotionChange)
    }
  }
})
</script>

<style scoped>
.app-shell {
  height: 100vh;
}

.aside {
  background: var(--surface);
  border-right: 1px solid var(--line);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
  z-index: 3;
}

.logo {
  height: 56px;
  display: flex;
  align-items: center;
  padding: 0 20px;
  gap: 10px;
  flex-shrink: 0;
}

.logo-icon {
  color: var(--accent);
}

.logo-text {
  color: var(--ink);
  font-size: 15px;
  font-weight: 600;
}

.user-panel {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 20px 16px;
  border-bottom: 1px solid var(--line);
  flex-shrink: 0;
}

.user-panel-name {
  color: var(--ink-2);
  font-size: 13px;
  font-weight: 400;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: var(--surface-2);
  border: 1px solid var(--line-strong);
  color: var(--ink-2);
  font-weight: 600;
  flex-shrink: 0;
}

.avatar-sm { width: 32px; height: 32px; font-size: 13px; }
.avatar-xs { width: 26px; height: 26px; font-size: 12px; }

.menu-stage {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.menu-indicator {
  position: absolute;
  left: 10px;
  top: 0;
  width: 2px;
  height: 0;
  border-radius: 1px;
  background: var(--accent);
  opacity: 0;
  z-index: 3;
  pointer-events: none;
  transition: transform 0.28s cubic-bezier(0.22, 0.8, 0.3, 1), height 0.28s cubic-bezier(0.22, 0.8, 0.3, 1),
    opacity 0.18s ease;
}

.menu-indicator.is-visible {
  opacity: 1;
}

.menu-scrollbar {
  flex: 1;
  overflow: hidden;
}

.el-menu {
  border-right: none;
  padding: 8px 10px 12px;
  --el-menu-item-height: 38px;
  --el-menu-base-level-padding: 12px;
}

.menu-group-label {
  padding: 16px 12px 6px;
  font-size: 12px;
  color: var(--muted);
  font-weight: 400;
}

:deep(.el-menu-item) {
  border-radius: var(--radius-sm);
  margin-bottom: 2px;
  font-size: 13px;
  transition: background-color 0.15s ease, color 0.15s ease;
}

:deep(.el-menu-item:hover) {
  background: var(--surface-2) !important;
  color: var(--ink) !important;
}

:deep(.el-menu-item.is-active) {
  background: var(--accent-soft) !important;
  color: var(--accent) !important;
  font-weight: 600;
}

.sidebar-footer {
  padding: 10px 10px 12px;
  border-top: 1px solid var(--line);
  flex-shrink: 0;
}

.logout-btn {
  color: var(--muted) !important;
  width: 100%;
  justify-content: flex-start;
  gap: 8px;
  font-size: 13px;
}

.logout-btn:hover {
  color: var(--ink) !important;
  background: var(--surface-2) !important;
}

.main-wrap {
  position: relative;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
  background: var(--bg);
}

/* ---------- 蓝图数据平面背景 ---------- */
.plane-backdrop {
  position: absolute;
  top: 56px;
  left: 0;
  right: 0;
  bottom: 0;
  overflow: hidden;
  pointer-events: none;
  z-index: 0;
}

/* 技术网格：48px 细格 + 240px 主格，极慢对角漂移，一整周期位移 240px 无缝衔接 */
.plane-grid {
  position: absolute;
  inset: -240px;
  background-image:
    linear-gradient(to right, rgba(31, 58, 95, 0.05) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(31, 58, 95, 0.05) 1px, transparent 1px),
    linear-gradient(to right, rgba(31, 58, 95, 0.075) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(31, 58, 95, 0.075) 1px, transparent 1px);
  background-size: 48px 48px, 48px 48px, 240px 240px, 240px 240px;
  will-change: transform;
  animation: planeGridDrift 150s linear infinite;
}

@keyframes planeGridDrift {
  from { transform: translate3d(0, 0, 0); }
  to { transform: translate3d(240px, 240px, 0); }
}

.plane-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}

.header {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: var(--surface);
  border-bottom: 1px solid var(--line);
  padding: 0 24px;
  height: 56px;
}

.header-left {
  flex: 1;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.icon-btn {
  color: var(--muted) !important;
  padding: 8px !important;
}

.icon-btn:hover {
  color: var(--ink) !important;
  background: var(--surface-2) !important;
}

.user-dropdown {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 5px 8px;
  border-radius: var(--radius-sm);
  transition: background-color 0.15s ease;
}

.user-dropdown:hover {
  background: var(--surface-2);
}

.user-name {
  color: var(--ink-2);
  font-size: 13px;
  font-weight: 400;
}

.main-content {
  position: relative;
  z-index: 1;
  background: transparent;
  overflow-y: auto;
  padding: 28px;
}

:deep(.el-breadcrumb__inner) {
  font-size: 13px;
}

@media (prefers-reduced-motion: reduce) {
  .plane-grid {
    animation: none !important;
    transform: none !important;
  }
  .menu-indicator {
    transition: none !important;
  }
}
</style>
