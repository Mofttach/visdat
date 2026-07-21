import ReactEChartsCore from 'echarts-for-react';
import { useDashboard } from '../lib/useData';
import { formatAngkaID, formatAngkaRingkas, nationalAggregates } from '../lib/metrics';
import { COLORS, ECHARTS_BASE } from '../lib/theme';

export default function BarRasio() {
  const { filteredData, selectedProvinsi, setSelectedProvinsi } = useDashboard();

  if (filteredData.length === 0) {
    return <div className="card"><div className="skeleton" style={{ height: 400 }} /></div>;
  }

  const sorted = [...filteredData]
    .filter(row => row.rasio_dokter_100rb != null)
    .sort((a, b) => a.rasio_dokter_100rb! - b.rasio_dokter_100rb!);

  const agg = nationalAggregates(filteredData);
  const rasioNasional = agg.rasioNasional ?? 0;
  const belowCount = sorted.filter(row => row.rasio_dokter_100rb! < rasioNasional).length;

  const option = {
    ...ECHARTS_BASE,
    grid: {
      left: 10,
      right: 42,
      top: 18,
      bottom: 34,
      containLabel: true,
    },
    xAxis: {
      type: 'value' as const,
      name: 'Dokter per 100.000 penduduk',
      nameLocation: 'middle' as const,
      nameGap: 28,
      nameTextStyle: {
        fontFamily: "'Outfit', sans-serif",
        fontSize: 11,
        color: COLORS.muted,
        fontWeight: 600,
      },
      axisLabel: {
        fontFamily: "'Space Mono', monospace",
        fontSize: 10,
        color: COLORS.muted,
        fontWeight: 700,
      },
      splitLine: {
        lineStyle: { color: COLORS.tint, type: 'dashed' as const },
      },
    },
    yAxis: {
      type: 'category' as const,
      data: sorted.map(row => row.provinsi),
      axisLabel: {
        fontFamily: "'Outfit', sans-serif",
        fontSize: 10,
        color: COLORS.ink,
        fontWeight: 600,
        width: 170,
        overflow: 'truncate' as const,
      },
      axisLine: { show: false },
      axisTick: { show: false },
    },
    series: [
      {
        type: 'bar' as const,
        data: sorted.map(row => ({
          value: row.rasio_dokter_100rb,
          rawData: row,
          itemStyle: {
            color: row.rasio_dokter_100rb! < rasioNasional ? COLORS.amber : COLORS.teal,
            opacity: selectedProvinsi && row.provinsi !== selectedProvinsi ? 0.24 : 1,
            borderRadius: [0, 4, 4, 0],
          },
        })),
        barMaxWidth: 14,
        emphasis: {
          itemStyle: {
            shadowBlur: 8,
            shadowColor: 'rgba(7,91,112,0.2)',
          },
        },
        markLine: {
          silent: true,
          symbol: 'none',
          lineStyle: {
            color: COLORS.petrol,
            type: 'dashed' as const,
            width: 1.5,
          },
          data: [
            {
              xAxis: rasioNasional,
              label: {
                show: false,
              },
            },
          ],
        },
      },
    ],
    tooltip: {
      ...ECHARTS_BASE.tooltip,
      trigger: 'axis' as const,
      axisPointer: { type: 'shadow' as const },
      formatter: (params: any) => {
        const point = params[0];
        const row = point.data.rawData;
        return `<strong>${point.name}</strong><br/>` +
          `Rasio dokter: <strong>${formatAngkaID(point.value, 1)}</strong> per 100 ribu<br/>` +
          `Jumlah dokter: ${formatAngkaRingkas(row.jumlah_dokter_total)}<br/>` +
          `Penduduk: ${row.penduduk != null ? formatAngkaRingkas(row.penduduk) : 'Data tidak tersedia'}`;
      },
    },
  };

  const handleClick = (params: any) => {
    if (params.name) {
      setSelectedProvinsi(params.name);
    }
  };

  return (
    <div className="card" id="panel-a-bar">
      <div className="section-eyebrow">Panel A | Perbandingan</div>
      <div className="card-question">
        Bagaimana perbandingan rasio dokter antarprovinsi?
      </div>
      <div className="chart-reference">
        Garis acuan menunjukkan rasio nasional {formatAngkaID(rasioNasional, 1)} dokter per 100 ribu penduduk
      </div>
      <div className="chart-container" style={{ height: Math.max(400, sorted.length * 24) }}>
        <ReactEChartsCore
          option={option}
          style={{ height: '100%', width: '100%' }}
          onEvents={{ click: handleClick }}
          notMerge
        />
      </div>
      <div className="card-insight">
        <strong>{belowCount} dari {sorted.length} provinsi</strong> berada di bawah rasio nasional tertimbang.
        Perbandingan memakai rasio dokter per 100.000 penduduk agar provinsi dengan jumlah penduduk berbeda tetap dapat dibaca setara.
      </div>
    </div>
  );
}
