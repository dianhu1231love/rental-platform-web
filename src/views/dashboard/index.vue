<!-- 首页数据看板：指标卡片、设备看板、回款趋势、工时统计、待办 -->
<script setup lang="ts">
defineOptions({ name: 'Dashboard' })

import { onMounted, ref } from 'vue'
import {
  getDashboardStats,
  getPaymentTrend,
  getEquipmentBoard,
  getHoursStat,
  getTodos,
} from '@/api/dashboard'
import { STAT_CARD_META } from '@/constants'
import { useUserStore } from '@/store/user'
import type {
  EquipmentBoard as EquipmentBoardData,
  HoursStat,
  PaymentTrend,
  StatCard,
  TodoItem,
} from '@/types'
import StatCards from './components/StatCards.vue'
import EquipmentBoard from './components/EquipmentBoard.vue'
import PaymentTrendChart from './components/PaymentTrendChart.vue'
import HoursChart from './components/HoursChart.vue'
import TodoList from './components/TodoList.vue'

const userStore = useUserStore()
const loading = ref(true)

const stats = ref<StatCard[]>([])
const equipment = ref<EquipmentBoardData | null>(null)
const trend = ref<PaymentTrend | null>(null)
const hours = ref<HoursStat | null>(null)
const todos = ref<TodoItem[]>([])

const errorMessage = ref('')

/** 并行加载看板全部数据 */
async function loadAll(): Promise<void> {
  loading.value = true
  errorMessage.value = ''
  try {
    const [statsRes, equipmentRes, trendRes, hoursRes, todosRes] = await Promise.all([
      getDashboardStats(),
      getEquipmentBoard(),
      getPaymentTrend(),
      getHoursStat(),
      getTodos(),
    ])
    const s = statsRes.data
    stats.value = STAT_CARD_META.map((meta) => ({
      ...meta,
      value: s[meta.key].value,
      trend: s[meta.key].trend,
    }))
    equipment.value = equipmentRes.data
    trend.value = trendRes.data
    hours.value = hoursRes.data
    todos.value = todosRes.data
  } catch (error) {
    // 存储 i18n key（或后端原始消息），模板中再翻译，切换语言后告警文案即时更新
    errorMessage.value = (error as Error | undefined)?.message || 'dashboard.loadFailed'
  } finally {
    loading.value = false
  }
}

/** 待办处理完成后从列表移除 */
function handleTodoHandled(id: string): void {
  todos.value = todos.value.filter((t) => t.id !== id)
}

onMounted(loadAll)
</script>

<template>
  <div v-loading="loading" class="app-container dashboard">
    <div class="welcome-bar">
      <h2>{{ $t('dashboard.title') }}</h2>
      <span class="welcome-text">{{ $t('dashboard.welcome') }}，{{ userStore.name }} 👋</span>
    </div>

    <el-alert
      v-if="errorMessage"
      :title="$t(errorMessage)"
      type="error"
      show-icon
      :closable="false"
      class="load-error"
    />

    <template v-if="!errorMessage">
      <StatCards :stats="stats" />

      <div class="dashboard-row">
        <el-card class="page-card dashboard-panel dashboard-panel--half">
          <template #header>
            <span class="card-title">{{ $t('dashboard.paymentTrend') }}</span>
          </template>
          <PaymentTrendChart v-if="trend" :data="trend" />
        </el-card>
        <el-card class="page-card dashboard-panel dashboard-panel--half">
          <template #header>
            <span class="card-title">{{ $t('dashboard.hoursStat') }}</span>
          </template>
          <HoursChart v-if="hours" :data="hours" />
        </el-card>
      </div>

      <div class="dashboard-row">
        <el-card class="page-card dashboard-panel dashboard-panel--wide">
          <template #header>
            <span class="card-title">{{ $t('dashboard.equipmentBoard') }}</span>
          </template>
          <EquipmentBoard v-if="equipment" :data="equipment" />
        </el-card>
        <el-card class="page-card dashboard-panel dashboard-panel--narrow">
          <template #header>
            <span class="card-title">{{ $t('dashboard.todos') }}</span>
          </template>
          <TodoList :todos="todos" @handled="handleTodoHandled" />
        </el-card>
      </div>
    </template>
  </div>
</template>

<style lang="scss" scoped>
.welcome-bar {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 16px;
  margin-bottom: 16px;

  h2 {
    margin: 0;
    font-size: 21px;
  }

  .welcome-text {
    color: #909399;
    font-size: 14px;
  }
}

.dashboard-row {
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  gap: 16px;
  margin-top: 16px;
}

.card-title {
  font-weight: 600;
  font-size: 16px;
}

.load-error {
  margin-top: 12px;
}

.dashboard-panel {
  display: flex;
  flex-direction: column;
  min-width: min(100%, 320px);
  flex: 1 1 420px;

  :deep(.el-card__body) {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
}

.dashboard-panel--wide {
  flex-grow: 7;
  flex-basis: 520px;
}

.dashboard-panel--narrow {
  flex-grow: 5;
  flex-basis: 360px;
}
</style>
