import { Database, Layers, MapPin } from 'lucide-react';
import { useDashboard } from '../lib/useData';

export default function SPKHero({ jumlahAlternatif }: { jumlahAlternatif: number }) {
  const { tahun, setTahun, availableYears } = useDashboard();

  return (
    <section className="spk-hero" aria-labelledby="spk-hero-title">
      <div className="spk-hero-main">
        <div className="section-eyebrow">Modul penelitian | Sistem pendukung keputusan</div>
        <h1 id="spk-hero-title">
          Prioritas Penempatan dan Redistribusi Dokter pada Puskesmas Antarprovinsi di Indonesia
          Menggunakan Metode AHP-TOPSIS
        </h1>
        <p>
          Rasio dokter nasional yang memadai belum menjamin pemerataan sampai fasilitas pelayanan kesehatan primer.
          Modul ini menghitung bobot kepentingan kriteria menggunakan <em>Analytical Hierarchy Process</em>, lalu
          meranking provinsi menggunakan <em>Technique for Order Preference by Similarity to Ideal Solution</em>
          {' '}sehingga menghasilkan urutan prioritas penempatan dokter, bukan sekadar pengelompokan wilayah.
        </p>

        <div className="spk-hero-meta">
          <span className="spk-hero-chip">
            <Layers size={14} strokeWidth={2.2} />
            Metode AHP-TOPSIS
          </span>
          <span className="spk-hero-chip">
            <MapPin size={14} strokeWidth={2.2} />
            {jumlahAlternatif} provinsi sebagai alternatif
          </span>
          <span className="spk-hero-chip">
            <Database size={14} strokeWidth={2.2} />
            BPS dan Kementerian Kesehatan RI
          </span>
        </div>
      </div>

      <div className="spk-hero-control">
        <label className="header-control">
          <span className="header-label">Tahun analisis</span>
          <select
            className="header-select"
            value={tahun}
            onChange={event => setTahun(Number(event.target.value))}
          >
            {availableYears.map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </label>
        <p className="spk-hero-hint">
          Seluruh perhitungan pada halaman ini dihitung ulang secara langsung mengikuti tahun yang dipilih.
        </p>
      </div>
    </section>
  );
}
