import { createRouter, createWebHashHistory } from 'vue-router'
import { ElMessage } from 'element-plus'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/Login.vue')
  },
  {
    path: '/',
    component: () => import('../views/Layout.vue'),
    redirect: '/dashboard',
    children: [
      { path: 'dashboard', name: 'Dashboard', component: () => import('../views/Dashboard.vue') },

      // 简历模块
      { path: 'resume/upload', name: 'ResumeUpload', component: () => import('../views/ResumeUpload.vue') },
      { path: 'resume', name: 'ResumeList', component: () => import('../views/ResumeList.vue') },
      { path: 'resume/:id', name: 'ResumeDetail', component: () => import('../views/ResumeDetail.vue') },
      { path: 'resume/scores', name: 'ResumeScores', component: () => import('../views/ResumeScores.vue') },

      // 面试模块
      { path: 'interview/create', name: 'InterviewCreate', component: () => import('../views/InterviewCreate.vue') },
      { path: 'interview', name: 'InterviewList', component: () => import('../views/InterviewList.vue') },
      { path: 'interview/reports', name: 'InterviewReports', component: () => import('../views/InterviewReports.vue') },
      { path: 'interview/session/:sessionId', name: 'InterviewSession', component: () => import('../views/InterviewSession.vue') },
      { path: 'interview/report/:sessionId', name: 'InterviewReport', component: () => import('../views/InterviewReport.vue') },

      // AI 面试助手
      { path: 'ai-helper', name: 'AiHelper', component: () => import('../views/AiHelper.vue') },

      // 知识库
      { path: 'knowledge', name: 'KnowledgeBase', component: () => import('../views/KnowledgeBase.vue') },

      // 数据
      { path: 'analytics', name: 'Analytics', component: () => import('../views/Analytics.vue') },

      // 我的
      { path: 'profile', name: 'Profile', component: () => import('../views/Profile.vue') },
      { path: 'account/security', name: 'AccountSecurity', component: () => import('../views/AccountSecurity.vue') },

      // 系统管理（仅 ADMIN）
      {
        path: 'admin/ai-models',
        name: 'AdminAiModels',
        component: () => import('../views/AdminAiModels.vue'),
        meta: { requiresAdmin: true }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

function getStoredRole() {
  try {
    return JSON.parse(localStorage.getItem('userInfo') || '{}').role
  } catch (e) {
    return undefined
  }
}

router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('token')
  if (to.path !== '/login' && !token) {
    next('/login')
    return
  }
  if (to.meta.requiresAdmin && getStoredRole() !== 'ADMIN') {
    ElMessage.error('无权限访问该页面，仅管理员可用')
    next(from.path && from.path !== to.path && from.path !== '/login' ? from.fullPath : '/dashboard')
    return
  }
  next()
})

export default router
