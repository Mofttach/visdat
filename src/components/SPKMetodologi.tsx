import { CRITERIA } from '../lib/spk';

const STEPS = [
  {
    title: 'Pengumpulan data',
    detail: 'Data penduduk, jumlah Puskesmas, persentase Puskesmas tanpa dokter, dan jumlah dokter per provinsi.',
  },
  {
    title: 'Penentuan kriteria',
    detail: 'Empat kriteria ditetapkan beserta sifat cost atau benefit terhadap urgensi penempatan dokter.',
  },
  {
    title: 'Pembobotan AHP',
    detail: 'Matriks perbandingan berpasangan skala Saaty diuji konsistensinya melalui nilai CR.',
  },
  {
    title: 'Perankingan TOPSIS',
    detail: 'Normalisasi, pembobotan, penentuan solusi ideal, lalu perhitungan nilai preferensi tiap provinsi.',
  },
  {
    title: 'Validasi dan rekomendasi',
    detail: 'Hasil peringkat dibandingkan dengan klasifikasi kuadran sebelum disusun menjadi rekomendasi.',
  },
];

export default function SPKMetodologi() {
  return (
    <div className="card" id="spk-metodologi">
      <div className="section-eyebrow">Metode penelitian</div>
      <div className="card-question">Bagaimana peringkat prioritas ini disusun?</div>

      <ol className="spk-steps">
        {STEPS.map((step, index) => (
          <li key={step.title} className="spk-step">
            <span className="spk-step-number">{index + 1}</span>
            <div>
              <span className="spk-step-title">{step.title}</span>
              <p className="spk-step-detail">{step.detail}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="spk-subtitle" style={{ marginTop: 'var(--space-xl)' }}>
        Kriteria penilaian dan sifatnya
      </div>
      <div className="spk-table-scroll">
        <table className="spk-table">
          <thead>
            <tr>
              <th>Kode</th>
              <th>Kriteria</th>
              <th>Satuan</th>
              <th>Sifat</th>
              <th>Dasar penetapan</th>
            </tr>
          </thead>
          <tbody>
            {CRITERIA.map(criterion => (
              <tr key={criterion.key}>
                <td className="spk-cell-name">{criterion.key}</td>
                <td className="spk-criteria-label">{criterion.label}</td>
                <td className="faint">{criterion.unit}</td>
                <td>
                  <span className={`spk-type spk-type-${criterion.type}`}>
                    {criterion.type === 'cost' ? 'cost' : 'benefit'}
                  </span>
                </td>
                <td className="spk-criteria-reason">{criterion.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card-insight">
        Kriteria bersifat <strong>cost</strong> berarti nilai yang lebih rendah menaikkan urgensi provinsi, sedangkan
        kriteria bersifat <strong>benefit</strong> berarti nilai yang lebih tinggi menaikkan urgensi. Sifat ini
        menentukan penetapan solusi ideal positif dan negatif pada tahap TOPSIS.
      </div>
    </div>
  );
}
