// 浏览器设备标识工具
// deviceId：浏览器级，localStorage 持久化
// machineHint：机器级，尽量跨浏览器稳定，仅用于“同机不同浏览器”的启发式判断

const DEVICE_ID_KEY = 'device_id'

let memoryDeviceId = ''
let cachedMachineHint = ''

/**
 * 获取浏览器级设备 ID。
 * 清缓存、换浏览器、隐私模式都会变，这是正常现象。
 */
export function getDeviceId() {
  try {
    let id = localStorage.getItem(DEVICE_ID_KEY)
    if (!id) {
      id = createUuid()
      localStorage.setItem(DEVICE_ID_KEY, id)
    }
    return id
  } catch (e) {
    // localStorage 不可用时退化为内存 ID
    if (!memoryDeviceId) {
      memoryDeviceId = createUuid()
    }
    return memoryDeviceId
  }
}

function createUuid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  // 兼容不支持 crypto.randomUUID 的环境
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

/**
 * 机器级指纹。
 * 取同机不同浏览器通常一致的信号，拼接后做 FNV-1a 哈希。
 * 不要放 User-Agent / canvas，跨浏览器不稳定。
 */
export function getMachineHint() {
  if (cachedMachineHint) {
    return cachedMachineHint
  }

  // 不要放 deviceMemory / userAgentData：只有 Chromium 有，
  // 同一台电脑用 Chrome 和 Firefox 会算出不同的 machineHint。
  const raw = [
    navigator.platform || '',
    navigator.hardwareConcurrency || '',
    screen.width || '',
    screen.height || '',
    screen.colorDepth || '',
    Intl.DateTimeFormat().resolvedOptions().timeZone || '',
    navigator.language || ''
  ].join('|')

  cachedMachineHint = fnv1a32(raw)
  return cachedMachineHint
}

function fnv1a32(str) {
  let hash = 0x811c9dc5
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash.toString(16).padStart(8, '0')
}

/**
 * 可读设备名，例如 “Chrome on Windows 10/11”。
 */
export function getDeviceName() {
  const ua = navigator.userAgent || ''
  return `${detectBrowser(ua)} on ${detectOS(ua)}`
}

function detectBrowser(ua) {
  if (/Edg\//.test(ua)) return 'Edge'
  if (/OPR\//.test(ua)) return 'Opera'
  if (/Firefox\//.test(ua)) return 'Firefox'
  if (/Chrome\//.test(ua)) return 'Chrome'
  if (/Safari\//.test(ua)) return 'Safari'
  return 'Unknown Browser'
}

function detectOS(ua) {
  if (/Windows NT 10\.0/.test(ua)) return 'Windows 10/11'
  if (/Windows/.test(ua)) return 'Windows'
  if (/Android/.test(ua)) return 'Android'
  if (/iPhone|iPad|iPod/.test(ua)) return 'iOS'
  if (/Mac OS X/.test(ua)) return 'macOS'
  if (/Linux/.test(ua)) return 'Linux'
  return 'Unknown OS'
}
