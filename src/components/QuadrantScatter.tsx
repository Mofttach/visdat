import { useMemo } from 'react';
import ReactEChartsCore from 'echarts-for-react';
import { useDashboard } from '../lib/useData';
import { classifyQuadrant, formatAngkaID, formatAngkaRingkas, median, nationalAggregates } from '../lib/metrics';
import { COLORS, ECHARTS_BASE, QUADRANT_COLORS } from '../lib/theme';

type ScatterPoint = {
  name: string;
  value: [number, number, number, string | null];
  rawData: {
    jumlah_dokter_total: number;
    jumlah_puskesmas: number;
  };
};

export default function QuadrantScatter() {
  const { filteredData, selectedProvinsi, setSelectedProvinsi } = useDashboard();

  const { scatterData, medianRasio, nasionalPersen, groupCounts } = useMemo(() => {
    const withRasio = filteredData.filter(row => row.rasio_dokter_100rb != null);
    const agg = nationalAggregates(filteredData);
    const med = median(withRasio.map(row => row.rasio_dokter_100rb!));
    const nasPersen = agg.persenPuskesmasTanpaDokter ?? 0;
    const counts: Record<string, number> = {
      'Relatif Baik': 0,
      'Prioritas Penempatan': 0,
      'Evaluasi Distribusi': 0,
      'Jumlah Terbatas': 0,
    };

    const data = withRasio.map(row => {
      const quadrant = classifyQuadrant(
        row.rasio_dokter_100rb,
        row.persen_puskesmas_tanpa_dokter,
        med,
        nasPersen
      );

      if (quadrant) {
        counts[quadrant] = (counts[quadrant] ?? 0) + 1;
      }

      return {
        name: row.provinsi,
        value: [
          row.rasio_dokter_100rb!,
          row.persen_puskesmas_tanpa_dokter,
          row.penduduk ?? 500000,
          quadrant,
        ] as [number, number, number, string | null],
        rawData: {
          jumlah_dokter_total: row.jumlah_dokter_total,
          jumlah_puskesmas: row.jumlah_puskesmas,
        },
      };
    });

    return {
      scatterData: data,
      medianRasio: med,
      nasionalPersen: nasPersen,
      groupCounts: counts,
    };
  }, [filteredData]);

  if (scatterData.length === 0) {
    return <div className="card card-hero"><div className="skeleton" style={{ height: 520 }} /></div>;
  }

  const xVals = scatterData.map(point => point.value[0]);
  const yVals = scatterData.map(point => point.value[1]);
  const n = xVals.length;
  const sumX = xVals.reduce((total, value) => total + value, 0);
  const sumY = yVals.reduce((total, value) => total + value, 0);
  const sumXY = xVals.reduce((total, value, index) => total + value * yVals[index], 0);
  const sumX2 = xVals.reduce((total, value) => total + value * value, 0);
  const denominator = n * sumX2 - sumX * sumX;
  const slope = denominator !== 0 ? (n * sumXY - sumX * sumY) / denominator : 0;
  const intercept = n > 0 ? (sumY - slope * sumX) / n : 0;

  const xMin = Math.max(0, Math.min(...xVals) * 0.82);
  const xMax = Math.max(...xVals) * 1.1;
  const regLine = denominator !== 0
    ? [
      [xMin, Math.max(0, slope * xMin + intercept)],
      [xMax, Math.max(0, slope * xMax + intercept)],
    ]
    : [];

  const outliers = denominator !== 0
    ? scatterData.filter(point => {
      const predicted = slope * point.value[0] + intercept;
      const residual = point.value[1] - predicted;
      return residual > 8;
    })
    : [];

  const maxPop = Math.max(...scatterData.map(point => point.value[2]));
  const sizeScale = (population: number) => Math.max(9, Math.min(44, (population / maxPop) * 44));
  const compactChart = typeof window !== 'undefined' && window.innerWidth < 640;

  const series: any[] = [
    {
      type: 'scatter' as const,
      data: scatterData.map(point => ({
        name: point.name,
        value: point.value,
        rawData: point.rawData,
        symbolSize: sizeScale(point.value[2]),
        itemStyle: {
          color: QUADRANT_COLORS[point.value[3] as string] || COLORS.muted,
          opacity: selectedProvinsi && point.name !== selectedProvinsi ? 0.16 : 0.86,
          borderColor: selectedProvinsi === point.name ? COLORS.petrolDeep : COLORS.white,
          borderWidth: selectedProvinsi === point.name ? 3 : 1,
        },
        label: {
          show: outliers.some(outlier => outlier.name === point.name) || selectedProvinsi === point.name,
          formatter: point.name.length > 16 ? point.name.slice(0, 13) + '...' : point.name,
          position: 'right' as const,
          fontFamily: "'Outfit', sans-serif",
          fontSize: 10,
          color: COLORS.ink,
          fontWeight: 600,
        },
      })),
      emphasis: {
        itemStyle: {
          shadowBlur: 12,
          shadowColor: 'rgba(7,91,112,0.26)',
        },
        label: {
          show: true,
        },
      },
      markLine: {
        silent: true,
        symbol: 'none',
        lineStyle: { width: 1.5, type: 'dashed' as const },
        data: [
          {
            xAxis: medianRasio,
            lineStyle: { color: COLORS.petrol },
            label: {
              formatter: `Median ${formatAngkaID(medianRasio, 1)}`,
              position: 'end' as const,
              fontFamily: "'Space Mono', monospace",
              fontSize: 9,
              color: COLORS.petrol,
              fontWeight: 700,
            },
          },
          {
            yAxis: nasionalPersen,
            lineStyle: { color: COLORS.amber },
            label: {
              formatter: `Nasional ${formatAngkaID(nasionalPersen, 1)}%`,
              position: 'end' as const,
              fontFamily: "'Space Mono', monospace",
              fontSize: 9,
              color: COLORS.amber,
              fontWeight: 700,
            },
          },
        ],
      },
      markArea: {
        silent: true,
        data: [
          [
            { xAxis: 0, yAxis: nasionalPersen, itemStyle: { color: 'rgba(201, 79, 124, 0.10)' } },
            { xAxis: medianRasio, yAxis: 'max' },
          ],
          [
            { xAxis: medianRasio, yAxis: nasionalPersen, itemStyle: { color: 'rgba(201, 79, 124, 0.13)' } },
            { xAxis: 'max', yAxis: 'max' },
          ],
          [
            { xAxis: 0, yAxis: 0, itemStyle: { color: 'rgba(200, 242, 244, 0.28)' } },
            { xAxis: medianRasio, yAxis: nasionalPersen },
          ],
          [
            { xAxis: medianRasio, yAxis: 0, itemStyle: { color: 'rgba(53, 183, 200, 0.18)' } },
            { xAxis: 'max', yAxis: nasionalPersen },
          ],
        ],
      },
    },
  ];

  if (regLine.length > 0) {
    series.push({
      type: 'line' as const,
      data: regLine,
      lineStyle: { color: COLORS.muted, width: 1.2, type: 'dotted' as const },
      symbol: 'none',
      tooltip: { show: false },
      silent: true,
    });
  }

  const option = {
    ...ECHARTS_BASE,
    grid: {
      left: 20,
      right: 82,
      top: 24,
      bottom: 60,
      containLabel: true,
    },
    xAxis: {
      type: 'value' as const,
      name: 'Rasio dokter per 100.000 penduduk',
      nameLocation: 'middle' as const,
      nameGap: 36,
      nameTextStyle: {
        fontFamily: "'Outfit', sans-serif",
        fontSize: 12,
        color: COLORS.ink,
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
      min: 0,
    },
    yAxis: {
      type: 'value' as const,
      name: 'Puskesmas tanpa dokter (%)',
      nameLocation: 'middle' as const,
      nameGap: 52,
      nameTextStyle: {
        fontFamily: "'Outfit', sans-serif",
        fontSize: 12,
        color: COLORS.ink,
        fontWeight: 600,
      },
      axisLabel: {
        fontFamily: "'Space Mono', monospace",
        fontSize: 10,
        color: COLORS.muted,
        fontWeight: 700,
        formatter: (value: number) => `${value}%`,
      },
      splitLine: {
        lineStyle: { color: COLORS.tint, type: 'dashed' as const },
      },
      min: 0,
    },
    series,
    tooltip: {
      ...ECHARTS_BASE.tooltip,
      trigger: 'item' as const,
      formatter: (params: any) => {
        if (!params.data?.value) return '';
        const [rasio, persen, population, quadrant] = params.data.value;
        return `<strong>${params.data.name}</strong><br/>` +
          `Rasio dokter: ${formatAngkaID(rasio, 1)} per 100 ribu<br/>` +
          `Puskesmas tanpa dokter: ${formatAngkaID(persen, 1)}%<br/>` +
          `Penduduk: ${formatAngkaRingkas(population)}<br/>` +
          `Jumlah dokter: ${formatAngkaRingkas(params.data.rawData.jumlah_dokter_total)}<br/>` +
          `Jumlah Puskesmas: ${formatAngkaID(params.data.rawData.jumlah_puskesmas, 0)}<br/>` +
          `<span style="color:${QUADRANT_COLORS[quadrant] || COLORS.muted};font-weight:700">Kelompok: ${quadrant || 'N/A'}</span>`;
      },
    },
    graphic: compactChart ? [] : [
      { type: 'text', left: '70%', top: 34, style: { text: 'Evaluasi distribusi', fontSize: 11, fontWeight: 700, fill: COLORS.amber, fontFamily: "'Outfit', sans-serif" } },
      { type: 'text', left: '8%', top: 34, style: { text: 'Prioritas penempatan', fontSize: 11, fontWeight: 700, fill: '#B83F6D', fontFamily: "'Outfit', sans-serif" } },
      { type: 'text', left: '70%', bottom: 74, style: { text: 'Relatif baik', fontSize: 11, fontWeight: 700, fill: COLORS.teal, fontFamily: "'Outfit', sans-serif" } },
      { type: 'text', left: '8%', bottom: 74, style: { text: 'Jumlah terbatas', fontSize: 11, fontWeight: 700, fill: COLORS.tealLight, fontFamily: "'Outfit', sans-serif" } },
    ],
  };

  const handleClick = (params: any) => {
    if (params.data?.name) {
      setSelectedProvinsi(params.data.name);
    }
  };

  return (
    <div className="card card-hero" id="panel-d-quadrant">
      <div className="section-eyebrow">Panel D | Hubungan indikator</div>
      <div className="card-question">
        Apakah rasio dokter tinggi selalu berarti Puskesmas memiliki dokter?
      </div>
      <div className="chart-container-hero" style={{ height: 560 }}>
        <ReactEChartsCore
          option={option}
          style={{ height: '100%', width: '100%' }}
          onEvents={{ click: handleClick }}
          notMerge
        />
      </div>
      <div className="card-insight" style={{ borderTopColor: COLORS.amber }}>
        Titik kanan atas menunjukkan provinsi dengan rasio dokter relatif tinggi tetapi persentase Puskesmas tanpa dokter juga tinggi.
        Pada filter ini ada <strong>{groupCounts['Evaluasi Distribusi']}</strong> provinsi dalam kelompok evaluasi distribusi dan <strong>{groupCounts['Prioritas Penempatan']}</strong> provinsi dalam kelompok prioritas penempatan.
      </div>
    </div>
  );
}
