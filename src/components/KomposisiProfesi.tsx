import { useMemo } from 'react';
import ReactEChartsCore from 'echarts-for-react';
import { useDashboard } from '../lib/useData';
import { formatAngkaID, giniByProfession } from '../lib/metrics';
import { COLORS, ECHARTS_BASE, PROFESSION_COLORS } from '../lib/theme';

export default function KomposisiProfesi() {
  const { filteredData, selectedProvinsi, setSelectedProvinsi } = useDashboard();

  const { chartData, giniData } = useMemo(() => {
    const withPop = filteredData.filter(row => row.penduduk != null && row.penduduk > 0);
    const sorted = [...withPop].sort((a, b) => {
      const ratioA = (a.jumlah_dokter_total / a.penduduk!) * 100000;
      const ratioB = (b.jumlah_dokter_total / b.penduduk!) * 100000;
      return ratioA - ratioB;
    });

    const chart = sorted.map(row => ({
      provinsi: row.provinsi,
      umum: Number(((row.jumlah_dokter_umum / row.penduduk!) * 100000).toFixed(1)),
      spesialis: Number(((row.jumlah_dokter_spesialis / row.penduduk!) * 100000).toFixed(1)),
    }));

    return { chartData: chart, giniData: giniByProfession(filteredData) };
  }, [filteredData]);

  if (chartData.length === 0) {
    return <div className="card"><div className="skeleton" style={{ height: 400 }} /></div>;
  }

  const option = {
    ...ECHARTS_BASE,
    grid: {
      left: 10,
      right: 20,
      top: 30,
      bottom: 74,
      containLabel: true,
    },
    legend: {
      data: ['Dokter umum', 'Dokter spesialis'],
      bottom: 0,
      textStyle: {
        fontFamily: "'Outfit', sans-serif",
        fontSize: 11,
        color: COLORS.muted,
        fontWeight: 600,
      },
    },
    xAxis: {
      type: 'category' as const,
      data: chartData.map(item => item.provinsi),
      axisLabel: {
        fontFamily: "'Outfit', sans-serif",
        fontSize: 9,
        color: COLORS.ink,
        fontWeight: 600,
        rotate: 55,
        interval: 0,
        width: 80,
        overflow: 'truncate' as const,
      },
      axisLine: { lineStyle: { color: COLORS.line } },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value' as const,
      name: 'dokter per 100.000 penduduk',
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
      },
      splitLine: {
        lineStyle: { color: COLORS.tint, type: 'dashed' as const },
      },
    },
    series: [
      {
        name: 'Dokter umum',
        type: 'bar' as const,
        stack: 'total',
        itemStyle: { color: PROFESSION_COLORS.umum },
        data: chartData.map(item => ({
          value: item.umum,
          itemStyle: {
            color: PROFESSION_COLORS.umum,
            opacity: selectedProvinsi && item.provinsi !== selectedProvinsi ? 0.22 : 1,
          },
        })),
        barMaxWidth: 18,
        emphasis: {
          itemStyle: { shadowBlur: 6, shadowColor: 'rgba(7,91,112,0.2)' },
        },
      },
      {
        name: 'Dokter spesialis',
        type: 'bar' as const,
        stack: 'total',
        itemStyle: { color: PROFESSION_COLORS.spesialis },
        data: chartData.map(item => ({
          value: item.spesialis,
          itemStyle: {
            color: PROFESSION_COLORS.spesialis,
            opacity: selectedProvinsi && item.provinsi !== selectedProvinsi ? 0.22 : 1,
          },
        })),
        barMaxWidth: 18,
        emphasis: {
          itemStyle: { shadowBlur: 6, shadowColor: 'rgba(201,79,124,0.2)' },
        },
      },
    ],
    tooltip: {
      ...ECHARTS_BASE.tooltip,
      trigger: 'axis' as const,
      axisPointer: { type: 'shadow' as const },
      formatter: (params: any) => {
        const name = params[0].axisValue;
        let html = `<strong>${name}</strong>`;
        for (const point of params) {
          html += `<br/>${point.seriesName}: <strong>${formatAngkaID(point.value, 1)}</strong> per 100 ribu`;
        }
        const total = params.reduce((sum: number, point: any) => sum + point.value, 0);
        html += `<br/>Total: <strong>${formatAngkaID(total, 1)}</strong> per 100 ribu`;
        return html;
      },
    },
  };

  const handleClick = (params: any) => {
    if (params.name) {
      setSelectedProvinsi(params.name);
    }
  };

  return (
    <div className="card" id="panel-e-profesi">
      <div className="section-eyebrow">Panel E | Komposisi</div>
      <div className="card-question">
        Bagaimana komposisi dokter umum dan spesialis antarprovinsi?
      </div>
      <div className="chart-container" style={{ height: 400 }}>
        <ReactEChartsCore
          option={option}
          style={{ height: '100%', width: '100%' }}
          onEvents={{ click: handleClick }}
          notMerge
        />
      </div>
      <div className="card-insight">
        Gini dokter umum <strong>{formatAngkaID(giniData.giniUmum, 3)}</strong> dan Gini dokter spesialis <strong>{formatAngkaID(giniData.giniSpesialis, 3)}</strong>.
        {giniData.giniSpesialis > giniData.giniUmum
          ? <> Dokter spesialis lebih terkonsentrasi pada provinsi tertentu sehingga distribusinya perlu dibaca terpisah dari dokter umum.</>
          : <> Kedua kelompok profesi memiliki tingkat ketimpangan yang relatif berdekatan.</>
        }
      </div>
    </div>
  );
}
