import { AlertTriangle, BarChart3, Building2, MapPin, Stethoscope } from 'lucide-react';
import { useDashboard } from '../lib/useData';
import {
  classifyQuadrant,
  formatAngkaID,
  formatAngkaRingkas,
  median,
  nationalAggregates,
} from '../lib/metrics';

export default function KpiStrip() {
  const { filteredData } = useDashboard();

  if (filteredData.length === 0) {
    return (
      <div className="kpi-strip" id="kpi-strip">
        {[1, 2, 3, 4, 5].map(index => (
          <div key={index} className="kpi-card skeleton" style={{ height: 154 }} />
        ))}
      </div>
    );
  }

  const agg = nationalAggregates(filteredData);
  const withRasio = filteredData.filter(row => row.rasio_dokter_100rb != null);
  const medianRasio = median(withRasio.map(row => row.rasio_dokter_100rb!));
  const nasionalPersen = agg.persenPuskesmasTanpaDokter ?? 0;
  const grouped = withRasio.map(row => classifyQuadrant(
    row.rasio_dokter_100rb,
    row.persen_puskesmas_tanpa_dokter,
    medianRasio,
    nasionalPersen
  ));
  const prioritasCount = grouped.filter(label => label === 'Prioritas Penempatan').length;
  const evaluasiCount = grouped.filter(label => label === 'Evaluasi Distribusi').length;

  const kpis = [
    {
      icon: <Stethoscope size={21} strokeWidth={2} />,
      label: 'Total Dokter',
      value: formatAngkaRingkas(agg.totalDokter),
      sub: 'dokter umum dan spesialis',
      alarm: false,
    },
    {
      icon: <BarChart3 size={21} strokeWidth={2} />,
      label: 'Rasio Dokter Nasional',
      value: agg.rasioNasional != null ? formatAngkaID(agg.rasioNasional, 1) : 'N/A',
      sub: 'dokter per 100 ribu penduduk',
      alarm: agg.rasioNasional != null && agg.rasioNasional < 100,
    },
    {
      icon: <Building2 size={21} strokeWidth={2} />,
      label: 'Puskesmas Tanpa Dokter',
      value: agg.persenPuskesmasTanpaDokter != null ? formatAngkaID(agg.persenPuskesmasTanpaDokter, 1) + '%' : 'N/A',
      sub: `dari ${formatAngkaRingkas(agg.totalPuskesmas)} Puskesmas`,
      alarm: agg.persenPuskesmasTanpaDokter != null && agg.persenPuskesmasTanpaDokter > 5,
    },
    {
      icon: <MapPin size={21} strokeWidth={2} />,
      label: 'Rasio Terendah',
      value: agg.mostDeficit ? agg.mostDeficit.provinsi : 'N/A',
      sub: agg.mostDeficit && agg.mostDeficit.rasio_dokter_100rb != null
        ? `${formatAngkaID(agg.mostDeficit.rasio_dokter_100rb, 1)} per 100 ribu`
        : '',
      alarm: true,
      smallValue: true,
    },
    {
      icon: <AlertTriangle size={21} strokeWidth={2} />,
      label: 'Prioritas Penempatan',
      value: `${prioritasCount}`,
      sub: `${evaluasiCount} provinsi perlu evaluasi distribusi`,
      alarm: prioritasCount > 0,
    },
  ];

  return (
    <div className="kpi-strip" id="kpi-strip">
      {kpis.map((kpi, index) => (
        <div key={index} className={`kpi-card ${kpi.alarm ? 'alarm' : ''}`}>
          <div className="kpi-icon">{kpi.icon}</div>
          <div className="kpi-label">{kpi.label}</div>
          <div className="kpi-value" style={kpi.smallValue ? { fontSize: '1.12rem', lineHeight: 1.2 } : undefined}>
            {kpi.value}
          </div>
          <div className="kpi-sub">{kpi.sub}</div>
        </div>
      ))}
    </div>
  );
}
