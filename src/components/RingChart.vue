<template>
  <v-chart :option="option" autoresize style="width: 100%; height: 260px" />
</template>

<script setup>
import { computed } from 'vue'
import VChart from 'vue-echarts'
import 'echarts'
import { FONT_SANS } from '../utils/font'

const props = defineProps({
  data: { type: Array, default: () => [] },   // [{name, value}]
  title: { type: String, default: '' }
})

// 单色系墨蓝深浅梯度，避免彩虹配色与绿色残留
const colors = ['#1f3a5f', '#47678f', '#7f92aa', '#b3c5db', '#dce1e8']

const option = computed(() => ({
  textStyle: { fontFamily: FONT_SANS },
  title: props.title ? { text: props.title, left: 'center', textStyle: { fontSize: 13, fontWeight: 600, color: '#3e4753' } } : undefined,
  tooltip: { trigger: 'item', formatter: '{b}: {c}', textStyle: { fontFamily: FONT_SANS } },
  series: [{
    type: 'pie',
    radius: ['45%', '68%'],
    center: ['50%', '55%'],
    itemStyle: { borderColor: '#fcfcfb', borderWidth: 1 },
    label: { color: '#3e4753', fontSize: 12 },
    labelLine: { lineStyle: { color: '#c2cad5' } },
    data: props.data.map((d, i) => ({ ...d, itemStyle: { color: colors[i % colors.length] } }))
  }]
}))
</script>
