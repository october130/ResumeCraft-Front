import axios from 'axios'
import { ElMessage } from 'element-plus'
import { getDeviceId, getMachineHint, getDeviceName } from '../utils/device'

// 创建 Axios 实例
const request = axios.create({
  baseURL: '/api',       // 所有请求以 /api 开头，Vite 代理转发到 8081
  timeout: 30000          // 30 秒超时
})

// 请求拦截器：自动带上 token
request.interceptors.request.use(
  config => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    // 设备标识：后端用来做会话绑定和同机识别
    config.headers['X-Device-Id'] = getDeviceId()
    config.headers['X-Machine-Hint'] = getMachineHint()
    config.headers['X-Device-Name'] = getDeviceName()

    return config
  },
  error => Promise.reject(error)
)

// 登录失效：清理本地登录态并跳回登录页
function handleUnauthorized(message) {
  localStorage.removeItem('token')
  localStorage.removeItem('userInfo')
  window.location.href = '/#/login'
  ElMessage.error(message || '登录已过期，请重新登录')
}

// 响应拦截器：统一处理错误
request.interceptors.response.use(
  response => {
    const res = response.data
    // 后端统一返回 { code, message, data }，业务错误也走 HTTP 200
    if (res && res.code && res.code !== 200) {
      const message = res.message || '请求失败'
      if (res.code === 401) {
        handleUnauthorized(message)
      } else {
        ElMessage.error(message)
      }
      return Promise.reject(new Error(message))
    }
    return res
  },
  error => {
    if (error.response?.status === 401) {
      handleUnauthorized(error.response?.data?.message)
    } else if (error.response?.status === 403) {
      ElMessage.error(error.response?.data?.message || '无权限')
    } else {
      ElMessage.error(error.response?.data?.message || error.message || '网络错误')
    }
    return Promise.reject(error)
  }
)

export default request
