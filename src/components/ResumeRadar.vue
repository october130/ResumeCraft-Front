<template>
  <div class="chart-wrapper">
    <v-chart :option="option" autoresize style="width: 100%; height: 300px" />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import VChart from 'vue-echarts'
import 'echarts'
import { FONT_SANS } from '../utils/font'

const props = defineProps({
  scores: { type: Object, default: () => ({}) }
})

const option = computed(() => ({
  textStyle: { fontFamily: FONT_SANS },
  radar: {
    indicator: [
      { name: '内容完整性', max: 25 },
      { name: '结构清晰度', max: 20 },
      { name: '技能匹配度', max: 25 },
      { name: '表达专业性', max: 15 },
      { name: '项目经验', max: 15 }
    ],
    shape: 'circle',
    splitNumber: 4,
    splitArea: { areaStyle: { color: ['transparent', 'transparent'] } },
    splitLine: { lineStyle: { color: '#dce1e8' } },
    axisLine: { lineStyle: { color: '#dce1e8' } },
    axisName: { color: '#3e4753', fontSize: 12, fontFamily: FONT_SANS }
  },
  series: [{
    type: 'radar',
    data: [{
      value: [
        props.scores.contentScore || 0,
        props.scores.structureScore || 0,
        props.scores.skillMatchScore || 0,
        props.scores.expressionScore || 0,
        props.scores.projectScore || 0
      ],
      name: '评分',
      areaStyle: { color: 'rgba(31, 58, 95, 0.12)' },
      lineStyle: { color: '#1f3a5f', width: 1.5 },
      itemStyle: { color: '#1f3a5f' }
    }]
  }]
}))
</script>

<style scoped>
.chart-wrapper { display: flex; justify-content: center; }
</style>
