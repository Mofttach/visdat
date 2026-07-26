import { useMemo } from 'react';
import { useDashboard } from '../lib/useData';
import { formatAngkaID } from '../lib/metrics';
import { QUADRANT_COLORS } from '../lib/theme';
import { kendallTau, type TopsisRow } from '../lib/spk';

/**
 * Cross-checks the TOPSIS order against the quadrant classification used by the
 * visualisation dashboard, so the two approaches can be compared directly.
 */
export default function SPKPerbandingan({ rows }: { rows: TopsisRow[] }) {
  const { setSelectedProvinsi, selectedProvinsi } = useDashboard();

  const { prioritas, overlap, tau } = useMemo(() => {
    const priorityRows = rows
      .filter(row => row.quadrant === 'Prioritas Penempatan')
      .sort((a, b) => a.rank - b.rank);

    const topSlice = new Set(rows.slice(0, priorityRows.length).map(row => row.provinsi));
    const matched = priorityRows.filter(row => topSlice.has(row.provinsi)).length;

    // Quadrant groups ordered by urgency, used as an ordinal series for tau.
    const quadrantScore: Record<string, number> = {
      'Prioritas Penempatan': 1,
      'Jumlah Terbatas': 2,
      'Evaluasi Distribusi': 3,
      'Relatif Baik': 4,
    };
    const scored = rows.filter(row => row.quadrant != null);
    const tauValue = kendallTau(
      scored.map(row => row.rank),
      scored.map(row => quadrantScore[row.quadrant as string] ?? 5)
    );

    return {
      prioritas: priorityRows,
      overlap: { matched, total: priorityRows.length },
      tau: tauValue,
    };
  }, [rows]);

  if (rows.length === 0) {
    return <div className="card"><div className="skeleton" style={{ height: 420 }} /></div>;
  }

  const overlapPercent = overlap.total > 0 ? (overlap.matched / overlap.total) * 100 : 0;

  return (
    <div className="card insight-panel" id="spk-perbandingan">
      <div className="section-eyebrow">Validasi | Kuadran vs TOPSIS</div>
      <div className="card-question">
        Apakah hasil SPK sejalan dengan klasifikasi kuadran?
      </div>

      <div className="spk-validasi-grid">
        <div className="spk-validasi-metric">
          <span className="spk-validasi-value">{overlap.matched}/{overlap.total}</span>
          <span className="spk-validasi-label">
            Provinsi kuadran prioritas yang juga masuk {overlap.total} peringkat teratas TOPSIS
            ({formatAngkaID(overlapPercent, 0)}%)
          </span>
        </div>
        <div className="spk-validasi-metric">
          <span className="spk-validasi-value">{formatAngkaID(tau, 3)}</span>
          <span className="spk-validasi-label">
            Kendall tau antara peringkat TOPSIS dan urutan kelompok kuadran
          </span>
        </div>
      </div>

      {prioritas.length > 0 ? (
        <>
          <div className="spk-subtitle" style={{ marginTop: 'var(--space-lg)' }}>
            Posisi provinsi kuadran prioritas penempatan
          </div>
          <ul className="spk-match-list">
            {prioritas.map(row => (
              <li key={row.provinsi}>
                <button
                  type="button"
                  className={`spk-match-item ${selectedProvinsi === row.provinsi ? 'active' : ''}`}
                  onClick={() => setSelectedProvinsi(row.provinsi)}
                >
                  <span
                    className="spk-match-rank"
                    style={{ background: QUADRANT_COLORS['Prioritas Penempatan'] }}
                  >
                    {row.rank}
                  </span>
                  <span className="spk-match-name">{row.provinsi}</span>
                  <span className="spk-match-score">{formatAngkaID(row.preference, 3)}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="spk-note" style={{ marginTop: 'var(--space-md)' }}>
          Tidak ada provinsi pada kelompok kuadran prioritas penempatan untuk filter ini.
        </p>
      )}

      <div className="insight-rekomendasi">
        <h4>Nilai tambah pendekatan SPK</h4>
        <p>
          Klasifikasi kuadran hanya memisahkan provinsi menjadi empat kelompok, sedangkan TOPSIS memberi urutan
          peringkat sehingga provinsi di dalam kelompok yang sama tetap dapat dibedakan tingkat urgensinya. Nilai
          Kendall tau menunjukkan seberapa sejalan kedua pendekatan tersebut.
        </p>
      </div>
    </div>
  );
}
