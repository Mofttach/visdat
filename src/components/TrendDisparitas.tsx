import ReactEChartsCore from 'echarts-for-react';
import { useDashboard } from '../lib/useData';
import { disparityTimeSeries, formatAngkaID, getWilayah } from '../lib/metrics';
import { COLORS, ECHARTS_BASE } from '../lib/theme';

export default function TrendDisparitas() {
  const { allData, wilayah } = useDashboard();
  const years = [2021, 2022, 2023, 2024];

  const seriesData = disparityTimeSeries(
    wilayah === 'Semua' ? allData : allData.filter(row => getWilayah(row.provinsi) === wilayah),
    years
  );

  const first = seriesData[0];
  const last = seriesData[seriesData.length - 1];
  const rasioStart = first?.rasioNasional ?? 0;
  const rasioEnd = last?.rasioNasional ?? 0;
  const aksesStart = first?.persenPuskesmasTanpaDokter ?? 0;
  const aksesEnd = last?.persenPuskesmasTanpaDokter ?? 0;
  const rasioTrend = rasioEnd > rasioStart ? 'meningkat' : rasioEnd < rasioStart ? 'menurun' : 'stabil';
  const aksesTrend = aksesEnd < aksesStart ? 'membaik' : aksesEnd > aksesStart ? 'memburuk' : 'stabil';

  const option = {
    ...ECHARTS_BASE,
    grid: {
      left: 10,
      right: 26,
      top: 40,
      bottom: 42,
      containLabel: true,
    },
    xAxis: {
      type: 'category' as const,
      data: years.map(String),
      axisLabel: {
        fontFamily: "'Space Mono', monospace",
        fontSize: 11,
        color: COLORS.ink,
        fontWeight: 700,
      },
      axisLine: { lineStyle: { color: COLORS.line } },
      axisTick: { show: false },
    },
    yAxis: [
      {
        type: 'value' as const,
        name: 'Rasio dokter',
        min: 0,
        nameTextStyle: {
          fontFamily: "'Outfit', sans-serif",
          fontSize: 10,
          color: COLORS.muted,
          fontWeight: 700,
        },
        axisLabel: {
          fontFamily: "'Space Mono', monospace",
          fontSize: 10,
          color: COLORS.muted,
          fontWeight: 700,
          formatter: (value: number) => formatAngkaID(value, 0),
        },
        splitLine: {
          lineStyle: { color: COLORS.tint, type: 'dashed' as const },
        },
      },
      {
        type: 'value' as const,
        name: 'Tanpa dokter',
        min: 0,
        position: 'right' as const,
        nameTextStyle: {
          fontFamily: "'Outfit', sans-serif",
          fontSize: 10,
          color: COLORS.amber,
          fontWeight: 700,
        },
        axisLabel: {
          fontFamily: "'Space Mono', monospace",
          fontSize: 10,
          color: COLORS.amber,
          fontWeight: 700,
          formatter: (value: number) => `${formatAngkaID(value, 0)}%`,
        },
        splitLine: { show: false },
      },
    ],
    legend: {
      data: ['Rasio dokter nasional', 'Puskesmas tanpa dokter'],
      bottom: 0,
      textStyle: {
        fontFamily: "'Outfit', sans-serif",
        fontSize: 10,
        color: COLORS.muted,
        fontWeight: 600,
      },
    },
    series: [
      {
        name: 'Rasio dokter nasional',
        type: 'line' as const,
        data: seriesData.map(item => item.rasioNasional != null ? Number(item.rasioNasional.toFixed(1)) : null),
        yAxisIndex: 0,
        lineStyle: { width: 3, color: COLORS.petrol },
        itemStyle: { color: COLORS.petrol },
        symbol: 'circle',
        symbolSize: 8,
        smooth: true,
        areaStyle: {
          color: {
            type: 'linear' as const,
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(53, 183, 200, 0.24)' },
              { offset: 1, color: 'rgba(53, 183, 200, 0.03)' },
            ],
          },
        },
      },
      {
        name: 'Puskesmas tanpa dokter',
        type: 'line' as const,
        data: seriesData.map(item => item.persenPuskesmasTanpaDokter != null ? Number(item.persenPuskesmasTanpaDokter.toFixed(2)) : null),
        yAxisIndex: 1,
        lineStyle: { width: 2.5, color: COLORS.amber },
        itemStyle: { color: COLORS.amber },
        symbol: 'diamond',
        symbolSize: 8,
        smooth: true,
      },
    ],
    tooltip: {
      ...ECHARTS_BASE.tooltip,
      trigger: 'axis' as const,
      formatter: (params: any) => {
        const year = params[0].axisValue;
        let html = `<strong>${year}</strong>`;
        for (const point of params) {
          const isPercent = point.seriesName.includes('Puskesmas');
          html += `<br/>${point.seriesName}: <strong>${formatAngkaID(point.value, isPercent ? 1 : 1)}${isPercent ? '%' : ''}</strong>`;
        }
        return html;
      },
    },
  };

  return (
    <div className="card" id="panel-b-trend">
      <div className="section-eyebrow">Panel B | Tren</div>
      <div className="card-question">
        Bagaimana rasio nasional dan kondisi Puskesmas berubah?
      </div>
      <div className="chart-container" style={{ height: 330 }}>
        <ReactEChartsCore
          option={option}
          style={{ height: '100%', width: '100%' }}
          notMerge
        />
      </div>
      <div className="card-insight">
        Rasio dokter nasional {rasioTrend} dari <strong>{formatAngkaID(rasioStart, 1)}</strong> menjadi <strong>{formatAngkaID(rasioEnd, 1)}</strong> per 100 ribu penduduk.
        Persentase Puskesmas tanpa dokter {aksesTrend} dari <strong>{formatAngkaID(aksesStart, 1)}%</strong> menjadi <strong>{formatAngkaID(aksesEnd, 1)}%</strong>.
      </div>
    </div>
  );
}
