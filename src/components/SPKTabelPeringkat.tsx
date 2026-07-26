import { Fragment, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Download, Crosshair } from 'lucide-react';
import { useDashboard } from '../lib/useData';
import { formatAngkaID } from '../lib/metrics';
import { QUADRANT_COLORS } from '../lib/theme';
import { CRITERIA, type TopsisRow } from '../lib/spk';

type SortKey = 'rank' | 'provinsi' | 'preference' | 'dPlus' | 'dMinus' | number;

interface Props {
  rows: TopsisRow[];
  excluded: string[];
  tahun: number;
}

export default function SPKTabelPeringkat({ rows, excluded, tahun }: Props) {
  const { setSelectedProvinsi } = useDashboard();
  const [sortKey, setSortKey] = useState<SortKey>('rank');
  const [ascending, setAscending] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);

  const sorted = useMemo(() => {
    const copy = [...rows];
    copy.sort((a, b) => {
      let comparison: number;
      if (sortKey === 'provinsi') {
        comparison = a.provinsi.localeCompare(b.provinsi, 'id-ID');
      } else if (typeof sortKey === 'number') {
        comparison = a.values[sortKey] - b.values[sortKey];
      } else {
        comparison = a[sortKey] - b[sortKey];
      }
      return ascending ? comparison : -comparison;
    });
    return copy;
  }, [rows, sortKey, ascending]);

  const toggleSort = (key: SortKey) => {
    if (key === sortKey) {
      setAscending(prev => !prev);
    } else {
      setSortKey(key);
      setAscending(key === 'rank' || key === 'provinsi');
    }
  };

  const handleExport = () => {
    const header = [
      'peringkat',
      'provinsi',
      ...CRITERIA.map(criterion => criterion.key.toLowerCase()),
      'd_plus',
      'd_minus',
      'nilai_preferensi',
      'kuadran',
    ];

    const lines = sorted.map(row => [
      row.rank,
      `"${row.provinsi}"`,
      ...row.values.map(value => value.toFixed(4)),
      row.dPlus.toFixed(6),
      row.dMinus.toFixed(6),
      row.preference.toFixed(6),
      `"${row.quadrant ?? ''}"`,
    ].join(','));

    const csv = [header.join(','), ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hasil-ahp-topsis-${tahun}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (rows.length === 0) {
    return <div className="card"><div className="skeleton" style={{ height: 420 }} /></div>;
  }

  const SortIcon = ({ column }: { column: SortKey }) => {
    if (column !== sortKey) return null;
    return ascending
      ? <ArrowUp size={11} strokeWidth={2.6} />
      : <ArrowDown size={11} strokeWidth={2.6} />;
  };

  return (
    <div className="card" id="spk-tabel">
      <div className="spk-table-header">
        <div>
          <div className="section-eyebrow">Hasil lengkap</div>
          <div className="card-question" style={{ marginBottom: 0 }}>
            Peringkat prioritas {rows.length} provinsi tahun {tahun}
          </div>
        </div>
        <button className="spk-export" type="button" onClick={handleExport}>
          <Download size={14} strokeWidth={2.2} />
          Unduh CSV
        </button>
      </div>

      <div className="spk-table-scroll">
        <table className="spk-table">
          <thead>
            <tr>
              <th className="sortable num" onClick={() => toggleSort('rank')}>
                <span>Rank <SortIcon column="rank" /></span>
              </th>
              <th className="sortable" onClick={() => toggleSort('provinsi')}>
                <span>Provinsi <SortIcon column="provinsi" /></span>
              </th>
              {CRITERIA.map((criterion, i) => (
                <th key={criterion.key} className="sortable num" onClick={() => toggleSort(i)}>
                  <span title={criterion.label}>
                    {criterion.key} <SortIcon column={i} />
                  </span>
                  <em>{criterion.unit}</em>
                </th>
              ))}
              <th className="sortable num" onClick={() => toggleSort('dPlus')}>
                <span>D+ <SortIcon column="dPlus" /></span>
              </th>
              <th className="sortable num" onClick={() => toggleSort('dMinus')}>
                <span>D- <SortIcon column="dMinus" /></span>
              </th>
              <th className="sortable num" onClick={() => toggleSort('preference')}>
                <span>Vi <SortIcon column="preference" /></span>
              </th>
              <th>Kuadran</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map(row => (
              <Fragment key={row.provinsi}>
                <tr
                  className={`spk-row ${expanded === row.provinsi ? 'expanded' : ''}`}
                  onClick={() => setExpanded(prev => (prev === row.provinsi ? null : row.provinsi))}
                >
                  <td className="num">
                    <span className={`spk-rank-chip ${row.rank <= 6 ? 'top' : ''}`}>{row.rank}</span>
                  </td>
                  <td className="spk-cell-name">{row.provinsi}</td>
                  {row.values.map((value, i) => (
                    <td key={i} className="num">{formatAngkaID(value, 2)}</td>
                  ))}
                  <td className="num faint">{formatAngkaID(row.dPlus, 4)}</td>
                  <td className="num faint">{formatAngkaID(row.dMinus, 4)}</td>
                  <td className="num strong">{formatAngkaID(row.preference, 4)}</td>
                  <td>
                    {row.quadrant ? (
                      <span
                        className="spk-quadrant-tag"
                        style={{
                          color: QUADRANT_COLORS[row.quadrant],
                          borderColor: QUADRANT_COLORS[row.quadrant],
                        }}
                      >
                        {row.quadrant}
                      </span>
                    ) : <span className="faint">-</span>}
                  </td>
                </tr>
                {expanded === row.provinsi && (
                  <tr className="spk-detail-row">
                    <td colSpan={9}>
                      <div className="spk-detail">
                        <div className="spk-detail-title">
                          Rincian perhitungan {row.provinsi}
                          <button
                            type="button"
                            className="spk-detail-link"
                            onClick={event => {
                              event.stopPropagation();
                              setSelectedProvinsi(row.provinsi);
                            }}
                          >
                            <Crosshair size={12} strokeWidth={2.2} />
                            Sorot provinsi ini
                          </button>
                        </div>
                        <div className="spk-detail-grid">
                          {CRITERIA.map((criterion, i) => (
                            <div key={criterion.key} className="spk-detail-item">
                              <span className="spk-detail-label">
                                {criterion.key} &middot; {criterion.short}
                              </span>
                              <span className="spk-detail-values">
                                nilai {formatAngkaID(row.values[i], 2)} &rarr;{' '}
                                normalisasi {formatAngkaID(row.normalized[i], 4)} &rarr;{' '}
                                terbobot <strong>{formatAngkaID(row.weighted[i], 4)}</strong>
                              </span>
                            </div>
                          ))}
                        </div>
                        <p className="spk-detail-formula">
                          Vi = D- / (D+ + D-) = {formatAngkaID(row.dMinus, 4)} / ({formatAngkaID(row.dPlus, 4)} +{' '}
                          {formatAngkaID(row.dMinus, 4)}) = <strong>{formatAngkaID(row.preference, 4)}</strong>
                        </p>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

      {excluded.length > 0 && (
        <p className="spk-note">
          {excluded.length} provinsi belum masuk perhitungan karena data penduduk belum tersedia sehingga rasio per
          100.000 penduduk tidak dapat dihitung: {excluded.join(', ')}.
        </p>
      )}

      <div className="card-insight">
        Klik satu baris untuk melihat rincian normalisasi, pembobotan, dan perhitungan nilai preferensi provinsi
        tersebut. Kolom C1 sampai C4 mengikuti urutan kriteria pada tahap AHP.
      </div>
    </div>
  );
}
