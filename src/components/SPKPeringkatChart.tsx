import ReactEChartsCore from 'echarts-for-react';
import { useDashboard } from '../lib/useData';
import { formatAngkaID } from '../lib/metrics';
import { COLORS, ECHARTS_BASE, interpolateColor } from '../lib/theme';
import { CRITERIA, type TopsisRow } from '../lib/spk';

const TOP_N = 12;

export default function SPKPeringkatChart({ rows }: { rows: TopsisRow[] }) {
  const { selectedProvinsi, setSelectedProvinsi } = useDashboard();

  if (rows.length === 0) {
    return <div className="card"><div className="skeleton" style={{ height: 420 }} /></div>;
  }

  // Chart reads bottom-up in ECharts, so reverse to put rank 1 on top.
  const top = rows.slice(0, TOP_N).reverse();
  const maxPreference = Math.max(...top.map(row => row.preference));
  const minPreference = Math.min(...top.map(row => row.preference));
  const span = maxPreference - minPreference || 1;

  const option = {
    ...ECHARTS_BASE,
    grid: { left: 10, right: 54, top: 18, bottom: 34, containLabel: true },
    xAxis: {
      type: 'value' as const,
      name: 'Nilai preferensi TOPSIS (Vi)',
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
      splitLine: { lineStyle: { color: COLORS.tint, type: 'dashed' as const } },
      max: 1,
      min: 0,
    },
    yAxis: {
      type: 'category' as const,
      data: top.map(row => `${row.rank}. ${row.provinsi}`),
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
        data: top.map(row => ({
          value: row.preference,
          rawData: row,
          itemStyle: {
            color: interpolateColor(
              COLORS.tealLight,
              '#B83F6D',
              (row.preference - minPreference) / span
            ),
            opacity: selectedProvinsi && row.provinsi !== selectedProvinsi ? 0.24 : 1,
            borderRadius: [0, 4, 4, 0],
          },
        })),
        barMaxWidth: 15,
        label: {
          show: true,
          position: 'right' as const,
          formatter: (params: any) => formatAngkaID(params.value, 3),
          fontFamily: "'Space Mono', monospace",
          fontSize: 10,
          fontWeight: 700,
          color: COLORS.muted,
        },
        emphasis: {
          itemStyle: { shadowBlur: 8, shadowColor: 'rgba(7,91,112,0.2)' },
        },
      },
    ],
    tooltip: {
      ...ECHARTS_BASE.tooltip,
      trigger: 'item' as const,
      formatter: (params: any) => {
        const row: TopsisRow = params.data.rawData;
        const criteriaLines = CRITERIA.map(
          (criterion, i) => `${criterion.short}: <strong>${formatAngkaID(row.values[i], 2)}</strong> ${criterion.unit}`
        ).join('<br/>');

        return `<strong>Peringkat ${row.rank} &middot; ${row.provinsi}</strong><br/>` +
          `Nilai preferensi: <strong>${formatAngkaID(row.preference, 4)}</strong><br/>` +
          `D+ ${formatAngkaID(row.dPlus, 4)} &middot; D- ${formatAngkaID(row.dMinus, 4)}<br/>` +
          `<span style="display:inline-block;margin-top:6px">${criteriaLines}</span>`;
      },
    },
  };

  const handleClick = (params: any) => {
    const row: TopsisRow | undefined = params.data?.rawData;
    if (row) setSelectedProvinsi(row.provinsi);
  };

  const leader = rows[0];

  return (
    <div className="card" id="spk-peringkat">
      <div className="section-eyebrow">Tahap 2 | TOPSIS</div>
      <div className="card-question">
        Provinsi mana yang paling mendesak untuk penempatan dokter?
      </div>
      <div className="chart-reference">
        Nilai preferensi mendekati 1 berarti provinsi paling dekat dengan kondisi paling membutuhkan dokter
      </div>
      <div className="chart-container" style={{ height: Math.max(400, top.length * 30) }}>
        <ReactEChartsCore
          option={option}
          style={{ height: '100%', width: '100%' }}
          onEvents={{ click: handleClick }}
          notMerge
        />
      </div>
      <div className="card-insight">
        <strong>{leader.provinsi}</strong> menempati peringkat prioritas tertinggi dengan nilai preferensi{' '}
        {formatAngkaID(leader.preference, 3)}. Peringkat dihitung dari jarak setiap provinsi terhadap solusi ideal
        positif dan negatif pada empat kriteria yang telah dibobot.
      </div>
    </div>
  );
}
