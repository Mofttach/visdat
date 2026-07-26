import { useMemo } from 'react';
import type { ProvinceRow } from '../lib/metrics';
import { formatAngkaID } from '../lib/metrics';
import type { TopsisRow } from '../lib/spk';

interface Props {
  rows: TopsisRow[];
  yearRows: ProvinceRow[];
  excluded: string[];
  tahun: number;
}

const PRIORITY_COUNT = 6;

/**
 * Recommendations are derived from the live ranking so the narrative always
 * matches the numbers shown above it.
 */
export default function SPKRekomendasi({ rows, yearRows, excluded, tahun }: Props) {
  const { prioritas, estimasiTanpaDokter, totalPuskesmas } = useMemo(() => {
    const top = rows.slice(0, PRIORITY_COUNT);

    let tanpaDokter = 0;
    let puskesmas = 0;
    for (const row of yearRows) {
      tanpaDokter += (row.persen_puskesmas_tanpa_dokter / 100) * row.jumlah_puskesmas;
      puskesmas += row.jumlah_puskesmas;
    }

    return {
      prioritas: top,
      estimasiTanpaDokter: Math.round(tanpaDokter),
      totalPuskesmas: puskesmas,
    };
  }, [rows, yearRows]);

  if (rows.length === 0) return null;

  return (
    <div className="card card-hero" id="spk-rekomendasi">
      <div className="section-eyebrow">Rekomendasi</div>
      <div className="card-question">
        Tindak lanjut apa yang disarankan dari hasil perankingan?
      </div>

      <ol className="spk-rekomendasi-list">
        <li>
          <h4>Memprioritaskan {PRIORITY_COUNT} provinsi peringkat teratas</h4>
          <p>
            Berdasarkan nilai preferensi tahun {tahun}, urutan prioritas penempatan dokter adalah{' '}
            {prioritas.map((row, index) => (
              <span key={row.provinsi}>
                <strong>{row.provinsi}</strong> ({formatAngkaID(row.preference, 3)})
                {index < prioritas.length - 1 ? ', ' : ''}
              </span>
            ))}
            . Intervensi pada provinsi tersebut dapat diarahkan pada penambahan dokter, insentif penempatan, dan
            pemantauan Puskesmas yang belum memiliki dokter.
          </p>
        </li>

        <li>
          <h4>Membedakan urgensi di dalam kelompok yang sama</h4>
          <p>
            Peringkat 1 dan peringkat {PRIORITY_COUNT} sama-sama tergolong mendesak, tetapi selisih nilai preferensi
            antara keduanya mencapai{' '}
            <strong>
              {formatAngkaID(prioritas[0].preference - prioritas[prioritas.length - 1].preference, 3)}
            </strong>
            . Selisih ini tidak terlihat pada klasifikasi kuadran, sehingga alokasi sumber daya yang terbatas dapat
            diurutkan lebih tepat menggunakan hasil TOPSIS.
          </p>
        </li>

        <li>
          <h4>Melengkapi data daerah otonomi baru</h4>
          <p>
            {excluded.length > 0 ? (
              <>
                Sebanyak {excluded.length} provinsi belum dapat diranking karena data penduduk belum tersedia, yaitu{' '}
                <strong>{excluded.join(', ')}</strong>. Pembaruan data penduduk diperlukan agar rasio dokter per
                100.000 penduduk dapat dihitung dan wilayah tersebut masuk dalam perhitungan prioritas.
              </>
            ) : (
              <>Seluruh provinsi pada tahun {tahun} telah memiliki data lengkap sehingga dapat masuk perhitungan.</>
            )}
          </p>
        </li>

        <li>
          <h4>Menggunakan sistem sebagai alat monitoring tahunan</h4>
          <p>
            Pada tahun {tahun} diperkirakan terdapat <strong>{formatAngkaID(estimasiTanpaDokter, 0)} unit</strong>{' '}
            Puskesmas tanpa dokter dari total {formatAngkaID(totalPuskesmas, 0)} unit. Angka ini dapat dijadikan titik
            awal evaluasi untuk menilai apakah kebijakan penempatan dokter pada tahun berikutnya berhasil menurunkan
            jumlah Puskesmas tanpa dokter.
          </p>
        </li>
      </ol>

      <div className="card-insight">
        Rekomendasi di atas dihitung ulang mengikuti tahun analisis dan bobot kriteria yang sedang dipilih, sehingga
        narasi selalu konsisten dengan angka pada tabel peringkat.
      </div>
    </div>
  );
}
