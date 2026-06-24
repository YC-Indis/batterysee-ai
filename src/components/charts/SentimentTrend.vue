<script setup lang="ts">
import { ref, watch, onMounted, onBeforeUnmount, nextTick } from 'vue';
import * as echarts from 'echarts';
import type { SentimentTrendProps } from '../../types/trendRadar';
import LoadingState from '../common/LoadingState.vue';
import EmptyState from '../common/EmptyState.vue';
import { useI18n } from '../../i18n';

const { t } = useI18n();

const props = withDefaults(defineProps<SentimentTrendProps>(), {
  loading: false,
  empty: false,
});

const chartRef = ref<HTMLDivElement>();
let chart: echarts.ECharts | null = null;
let resizeObserver: ResizeObserver | null = null;

function renderChart() {
  if (!chartRef.value || !props.data?.length) return;
  const el = chartRef.value;
  if (el.clientWidth === 0 || el.clientHeight === 0) return;

  if (!chart) {
    chart = echarts.init(el);
  }

  const dates = props.data.map((d) => d.date.slice(5)); // MM-DD
  const positive = props.data.map((d) => d.positive);
  const negative = props.data.map((d) => d.negative);
  const neutral  = props.data.map((d) => d.neutral);

  const option: echarts.EChartsCoreOption = {
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(255,255,255,0.95)',
      borderColor: '#E5E7EB',
      borderWidth: 1,
      textStyle: { color: '#1F2937', fontSize: 13 },
    },
    legend: {
      bottom: 0,
      icon: 'roundRect',
      itemWidth: 12,
      itemHeight: 4,
      textStyle: { color: '#4B5563', fontSize: 12 },
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '12%',
      top: '5%',
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      data: dates,
      boundaryGap: false,
      axisLine: { lineStyle: { color: '#E5E7EB' } },
      axisLabel: { color: '#6B7280', fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { lineStyle: { color: '#F3F4F6' } },
      axisLabel: { color: '#6B7280', fontSize: 11 },
    },
    series: [
      {
        name: t('charts.sentimentPositive'),
        type: 'line',
        data: positive,
        smooth: true,
        symbol: 'circle',
        symbolSize: 5,
        lineStyle: { color: '#52C41A', width: 2 },
        itemStyle: { color: '#52C41A' },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(82,196,26,0.25)' },
            { offset: 1, color: 'rgba(82,196,26,0.02)' },
          ]),
        },
      },
      {
        name: t('charts.sentimentNegative'),
        type: 'line',
        data: negative,
        smooth: true,
        symbol: 'circle',
        symbolSize: 5,
        lineStyle: { color: '#FF4D4F', width: 2 },
        itemStyle: { color: '#FF4D4F' },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(255,77,79,0.25)' },
            { offset: 1, color: 'rgba(255,77,79,0.02)' },
          ]),
        },
      },
      {
        name: t('charts.sentimentNeutral'),
        type: 'line',
        data: neutral,
        smooth: true,
        symbol: 'circle',
        symbolSize: 5,
        lineStyle: { color: '#909399', width: 2 },
        itemStyle: { color: '#909399' },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(144,147,153,0.2)' },
            { offset: 1, color: 'rgba(144,147,153,0.02)' },
          ]),
        },
      },
    ],
  };

  chart.setOption(option);
}

function handleResize() {
  chart?.resize();
}

onMounted(() => {
  if (chartRef.value) {
    resizeObserver = new ResizeObserver(() => {
      if (!props.loading && !props.empty) renderChart();
    });
    resizeObserver.observe(chartRef.value);
  }
  nextTick(() => { if (!props.loading && !props.empty) renderChart(); });
  window.addEventListener('resize', handleResize);
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize);
  resizeObserver?.disconnect();
  chart?.dispose();
  chart = null;
});

watch(
  () => [props.data, props.loading, props.empty],
  () => {
    if (!props.loading && !props.empty) nextTick(() => renderChart());
    else chart?.clear();
  },
  { deep: true }
);
</script>

<template>
  <div class="dashboard-card">
    <div class="dashboard-card__title">{{ title || t('charts.sentimentTrend') }}</div>
    <div class="dashboard-card__body">
      <LoadingState v-if="loading" />
      <EmptyState v-else-if="empty || !data?.length" />
      <div v-else ref="chartRef" class="chart-container" />
    </div>
  </div>
</template>

<style scoped lang="scss">
.chart-container {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
}
</style>
