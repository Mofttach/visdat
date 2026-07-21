import { useDashboard } from '../lib/useData';
import { classifyQuadrant, formatAngkaID, median, nationalAggregates } from '../lib/metrics';

export default function RingkasanInsight() {
  const { filteredData, tahun } = useDashboard();

  if (filteredData.length === 0) {
    return <div className="card"><div className="skeleton" style={{ height: 300 }} /></div>;
  }

  const agg = nationalAggregates(filteredData);
  const withRasio = filteredData.filter(row => row.rasio_dokter_100rb != null);
  const medianRasio = median(withRasio.map(row => row.rasio_dokter_100rb!));
  const nasionalPersen = agg.persenPuskesmasTanpaDokter ?? 0;
  const groups = withRasio.map(row => classifyQuadrant(
    row.rasio_dokter_100rb,
    row.persen_puskesmas_tanpa_dokter,
    medianRasio,
    nasionalPersen
  ));
  const prioritasCount = groups.filter(group => group === 'Prioritas Penempatan').length;
  const evaluasiCount = groups.filter(group => group === 'Evaluasi Distribusi').length;
  const relatifBaikCount = groups.filter(group => group === 'Relatif Baik').length;

  const rasioStr = agg.rasioNasional != null ? formatAngkaID(agg.rasioNasional, 1) : 'N/A';
  const persen = agg.persenPuskesmasTanpaDokter != null ? formatAngkaID(agg.persenPuskesmasTanpaDokter, 1) : 'N/A';
  const defisit = agg.mostDeficit;

  return (
    <div className="card insight-panel" id="panel-f-insight">
      <div className="section-eyebrow">Panel F | Ringkasan</div>
      <h3>Temuan utama {tahun}</h3>
      <ul className="insight-list">
        <li>
          Rasio dokter nasional tercatat <strong>{rasioStr}</strong> per 100.000 penduduk.
          Angka ini memberi pembanding yang lebih adil antarprovinsi.
        </li>
        <li className="alarm">
          <strong>{persen}%</strong> Puskesmas tidak memiliki dokter setelah dihitung secara tertimbang menurut jumlah Puskesmas.
        </li>
        <li>
          <strong>{prioritasCount}</strong> provinsi berada dalam kelompok prioritas penempatan karena rasio dokter rendah dan Puskesmas tanpa dokter relatif tinggi.
        </li>
        <li className="alarm">
          <strong>{evaluasiCount}</strong> provinsi perlu evaluasi distribusi karena rasio dokter relatif tinggi tetapi sebagian Puskesmas masih tanpa dokter.
        </li>
      </ul>
      <div className="insight-rekomendasi">
        <h4>Arah rekomendasi</h4>
        <p>
          Penambahan dan penempatan dokter perlu diprioritaskan pada kelompok prioritas penempatan.
          {defisit && <> Fokus awal dapat diarahkan ke <strong>{defisit.provinsi}</strong> dengan rasio {defisit.rasio_dokter_100rb != null ? formatAngkaID(defisit.rasio_dokter_100rb, 1) : 'N/A'} per 100 ribu penduduk.</>}
          {' '}Kelompok evaluasi distribusi perlu ditelaah karena ketersediaan dokter pada tingkat provinsi belum sepenuhnya tercermin pada Puskesmas.
          {relatifBaikCount > 0 && <> Kelompok relatif baik dapat digunakan sebagai pembanding awal untuk mempelajari pola distribusi tenaga dokter.</>}
        </p>
      </div>
    </div>
  );
}
