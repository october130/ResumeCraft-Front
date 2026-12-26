<template>
  <div class="account-security">
    <div class="page-head">
      <div>
        <h2>账号安全</h2>
        <p class="page-sub">查看账号资料与安全设置</p>
      </div>
    </div>

    <div class="dossier">
      <!-- 身份栏 -->
      <aside class="rail">
        <div class="avatar">{{ avatarText }}</div>
        <div class="rail-name">{{ userStore.username || '用户' }}</div>
        <div class="rail-role">普通用户</div>
        <div class="rail-divider"></div>
        <div class="rail-meta">
          <span>用户 ID</span>
          <strong>{{ userStore.userInfo?.userId || '-' }}</strong>
        </div>
      </aside>

      <!-- 详细信息 -->
      <section class="body">
        <div class="block">
          <h3 class="section-title">账号信息</h3>
          <div class="kv-grid">
            <div class="kv">
              <span class="kv-label">用户名</span>
              <span class="kv-value">{{ userStore.username || '-' }}</span>
            </div>
            <div class="kv">
              <span class="kv-label">登录方式</span>
              <span class="kv-value">密码登录</span>
            </div>
            <div class="kv">
              <span class="kv-label">用户 ID</span>
              <span class="kv-value">{{ userStore.userInfo?.userId || '-' }}</span>
            </div>
            <div class="kv">
              <span class="kv-label">注册时间</span>
              <span class="kv-value">-</span>
            </div>
          </div>
        </div>

        <div class="block">
          <h3 class="section-title">安全设置</h3>
          <div class="row-list">
            <div class="row">
              <span class="row-left">
                <el-icon :size="16"><Iphone /></el-icon>
                <span>手机号</span>
              </span>
              <span class="row-value">已绑定</span>
            </div>
            <div class="row">
              <span class="row-left">
                <el-icon :size="16"><Message /></el-icon>
                <span>邮箱</span>
              </span>
              <span class="row-value">未设置</span>
            </div>
            <div class="row">
              <span class="row-left">
                <el-icon :size="16"><Lock /></el-icon>
                <span>登录密码</span>
              </span>
              <span class="row-value">已设置</span>
            </div>
          </div>
        </div>

        <div class="block last">
          <h3 class="section-title">登录记录</h3>
          <div class="row-list">
            <div class="row">
              <span class="row-left">
                <el-icon :size="16"><Clock /></el-icon>
                <span>上次登录</span>
              </span>
              <span class="row-value">当前会话</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useUserStore } from '../store/user'
const userStore = useUserStore()
const avatarText = computed(() => (userStore.username || '用').slice(0, 1).toUpperCase())
</script>

<style scoped>
.account-security {
  max-width: 1000px;
  margin: 0 auto;
}

.dossier {
  display: grid;
  grid-template-columns: 240px minmax(0, 1fr);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  overflow: hidden;
}

.rail {
  background: var(--surface-2);
  border-right: 1px solid var(--line);
  padding: 36px 24px;
  text-align: center;
}

.avatar {
  width: 72px;
  height: 72px;
  margin: 0 auto;
  border-radius: 50%;
  background: var(--accent-soft);
  border: 1px solid var(--accent-line);
  color: var(--accent);
  font-size: 26px;
  font-weight: 600;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.rail-name {
  margin-top: 14px;
  font-size: 16px;
  font-weight: 600;
  color: var(--ink);
  word-break: break-all;
}

.rail-role {
  margin-top: 4px;
  font-size: 12px;
  color: var(--muted);
}

.rail-divider {
  margin: 24px 0 16px;
  border-top: 1px solid var(--line);
}

.rail-meta {
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 12px;
  color: var(--muted);
}

.rail-meta strong {
  font-weight: 600;
  color: var(--ink-2);
  font-variant-numeric: tabular-nums;
  word-break: break-all;
}

.body {
  padding: 28px 32px;
}

.block {
  padding-bottom: 24px;
  margin-bottom: 24px;
  border-bottom: 1px solid var(--line);
}

.block.last {
  padding-bottom: 0;
  margin-bottom: 0;
  border-bottom: none;
}

.block .section-title {
  margin-bottom: 12px;
}

.kv-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  column-gap: 40px;
}

.kv {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 11px 0;
  border-bottom: 1px solid var(--line);
  font-size: 13px;
}

.kv-label {
  color: var(--muted);
}

.kv-value {
  color: var(--ink);
  font-weight: 400;
  font-variant-numeric: tabular-nums;
  word-break: break-all;
  text-align: right;
}

.row-list {
  display: flex;
  flex-direction: column;
}

.row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 11px 0;
  border-bottom: 1px solid var(--line);
  font-size: 13px;
}

.row:first-child { padding-top: 0; }
.row:last-child { border-bottom: none; padding-bottom: 0; }

.row-left {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--ink-2);
}

.row-left .el-icon {
  color: var(--muted);
}

.row-value {
  color: var(--muted);
}

@media (max-width: 760px) {
  .dossier {
    grid-template-columns: 1fr;
  }
  .rail {
    border-right: none;
    border-bottom: 1px solid var(--line);
  }
  .kv-grid {
    grid-template-columns: 1fr;
  }
}
</style>
