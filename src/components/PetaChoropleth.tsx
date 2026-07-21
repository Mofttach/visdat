import { useEffect, useMemo, useState } from 'react';
import ReactEChartsCore from 'echarts-for-react/lib/core';
import * as echarts from 'echarts/core';
import { MapChart } from 'echarts/charts';
import {
  GeoComponent,
  TooltipComponent,
  VisualMapComponent,
} from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import { useDashboard } from '../lib/useData';
import { formatAngkaID } from '../lib/metrics';
import { COLORS, ECHARTS_BASE } from '../lib/theme';

echarts.use([
  MapChart,
  TooltipComponent,
  VisualMapComponent,
  GeoComponent,
  CanvasRenderer,
]);

type MapMetric = 'rasio' | 'puskesmas';

let mapRegisteredGlobal = false;

export default function PetaChoropleth() {
  const { filteredData, geoJson, selectedProvinsi, setSelectedProvinsi } = useDashboard();
  const [metric, setMetric] = useState<MapMetric>('rasio');
  const [ready, setReady] = useState(mapRegisteredGlobal);

  useEffect(() => {
    if (geoJson && !mapRegisteredGlobal) {
      try {
        echarts.registerMap('indonesia', geoJson as any);
        mapRegisteredGlobal = true;
        setReady(true);
      } catch (err) {
        console.error('Failed to register map:', err);
      }
    } else if (mapRegisteredGlobal && !ready) {
      setReady(true);
    }
  }, [geoJson, ready]);

  const dataMap = useMemo(() => {
    return filteredData.map(row => ({
      name: row.provinsi,
      value: metric === 'rasio'
        ? (row.rasio_dokter_100rb ?? undefined)
        : row.persen_puskesmas_tanpa_dokter,
      rawData: row,
    }));
  }, [filteredData, metric]);

  if (!ready || filteredData.length === 0) {
    return <div className="card"><div className="skeleton" style={{ height: 400 }} /></div>;
  }

  const isRasio = metric === 'rasio';
  const validValues = dataMap.filter(item => item.value !== undefined).map(item => item.value as number);
  const minVal = validValues.length > 0 ? Math.min(...validValues) : 0;
  const maxVal = validValues.length > 0 ? Math.max(...validValues) : 100;
  const topProvince = dataMap
    .filter(item => item.value !== undefined)
    .sort((a, b) => (b.value as number) - (a.value as number))[0];

  const option = {
    ...ECHARTS_BASE,
    tooltip: {
      ...ECHARTS_BASE.tooltip,
      trigger: 'item' as const,
      formatter: (params: any) => {
        if (params.value === undefined || params.value === null || isNaN(params.value)) {
          return `<strong>${params.name}</strong><br/>Data tidak tersedia`;
        }
        const label = isRasio ? 'Rasio dokter per 100 ribu' : 'Puskesmas tanpa dokter';
        const value = isRasio
          ? formatAngkaID(params.value, 1)
          : formatAngkaID(params.value, 2) + '%';
        return `<strong>${params.name}</strong><br/>${label}: <strong>${value}</strong>`;
      },
    },
    visualMap: {
      min: minVal,
      max: maxVal,
      left: 'left',
      bottom: 20,
      text: [isRasio ? 'Tinggi' : 'Tinggi (%)', isRasio ? 'Rendah' : 'Rendah (%)'],
      textStyle: {
        fontFamily: "'Outfit', sans-serif",
        fontSize: 10,
        color: COLORS.muted,
        fontWeight: 700,
      },
      inRange: {
        color: isRasio
          ? [COLORS.amberLight, '#FBEAF1', COLORS.tealPale, '#8EE3E5', COLORS.tealLight, COLORS.teal, COLORS.petrol]
          : [COLORS.tealPale, '#8EE3E5', '#FBEAF1', COLORS.amberLight, COLORS.amber],
      },
      calculable: true,
      itemWidth: 12,
      itemHeight: 100,
    },
    series: [
      {
        name: isRasio ? 'Rasio dokter' : 'Puskesmas tanpa dokter',
        type: 'map' as const,
        map: 'indonesia',
        nameProperty: 'PROVINSI',
        roam: true,
        scaleLimit: { min: 0.8, max: 5 },
        data: dataMap.map(item => ({
          name: item.name,
          value: item.value,
          itemStyle: selectedProvinsi && item.name !== selectedProvinsi
            ? { opacity: 0.3 }
            : selectedProvinsi && item.name === selectedProvinsi
              ? { borderColor: COLORS.petrolDeep, borderWidth: 3 }
              : undefined,
          label: selectedProvinsi && item.name === selectedProvinsi
            ? { show: true, fontWeight: 'bold' as const, fontSize: 11 }
            : undefined,
        })),
        emphasis: {
          label: { show: true, fontSize: 11, fontWeight: 'bold' as const },
          itemStyle: {
            areaColor: COLORS.tealLight,
            shadowBlur: 12,
            shadowColor: 'rgba(7,91,112,0.26)',
          },
        },
        select: {
          label: { show: true, fontWeight: 'bold' as const },
          itemStyle: { borderColor: COLORS.petrolDeep, borderWidth: 2 },
        },
        label: {
          show: false,
          fontSize: 9,
          color: COLORS.ink,
        },
        itemStyle: {
          borderColor: COLORS.white,
          borderWidth: 1,
        },
      },
    ],
  };

  const handleClick = (params: any) => {
    if (params.name) {
      setSelectedProvinsi(params.name);
    }
  };

  return (
    <div className="card" id="panel-c-map">
      <div className="section-eyebrow">Panel C | Peta</div>
      <div className="card-question">
        Bagaimana sebaran geografis indikator utama?
      </div>
      <div className="toggle-group">
        <button
          className={`toggle-btn ${metric === 'rasio' ? 'active' : ''}`}
          onClick={() => setMetric('rasio')}
        >
          Rasio dokter
        </button>
        <button
          className={`toggle-btn ${metric === 'puskesmas' ? 'active' : ''}`}
          onClick={() => setMetric('puskesmas')}
        >
          Puskesmas tanpa dokter
        </button>
      </div>
      <div className="chart-container" style={{ height: 420 }}>
        <ReactEChartsCore
          echarts={echarts}
          option={option}
          style={{ height: '100%', width: '100%' }}
          onEvents={{ click: handleClick }}
          notMerge
        />
      </div>
      <div className="card-insight">
        {topProvince
          ? isRasio
            ? <>Warna lebih gelap menunjukkan rasio dokter lebih tinggi. Nilai tertinggi pada filter ini ada di <strong>{topProvince.name}</strong> dengan <strong>{formatAngkaID(topProvince.value as number, 1)}</strong> dokter per 100 ribu penduduk.</>
            : <>Warna lebih hangat menunjukkan proporsi Puskesmas tanpa dokter lebih tinggi. Nilai tertinggi pada filter ini ada di <strong>{topProvince.name}</strong> sebesar <strong>{formatAngkaID(topProvince.value as number, 1)}%</strong>.</>
          : <>Data untuk indikator ini belum tersedia pada filter yang dipilih.</>
        }
      </div>
    </div>
  );
}
