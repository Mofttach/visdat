import { RotateCcw, CheckCircle2, AlertTriangle } from 'lucide-react';
import { CRITERIA, SAATY_SCALE, formatSaaty, type AhpResult } from '../lib/spk';
import { formatAngkaID } from '../lib/metrics';

interface Props {
  upper: Record<string, number>;
  onChange: (key: string, value: number) => void;
  onReset: () => void;
  ahp: AhpResult;
  isDefault: boolean;
}

export default function SPKBobotPanel({ upper, onChange, onReset, ahp, isDefault }: Props) {
  const n = CRITERIA.length;
  const maxWeight = Math.max(...ahp.weights);

  return (
    <div className="card" id="spk-bobot">
      <div className="section-eyebrow">Tahap 1 | AHP</div>
      <div className="card-question">
        Seberapa penting setiap kriteria dibandingkan kriteria lain?
      </div>
      <div className="chart-reference">
        Skala Saaty 1 sampai 9. Nilai 3 pada baris C2 kolom C1 berarti C2 tiga kali lebih penting daripada C1
      </div>

      <div className="spk-ahp-layout">
        <div className="spk-matrix-wrap">
          <div className="spk-subtitle">Matriks perbandingan berpasangan</div>
          <div className="spk-matrix" style={{ gridTemplateColumns: `auto repeat(${n}, minmax(0, 1fr))` }}>
            <div className="spk-matrix-corner" />
            {CRITERIA.map(criterion => (
              <div key={`head-${criterion.key}`} className="spk-matrix-head" title={criterion.label}>
                {criterion.key}
              </div>
            ))}

            {CRITERIA.map((rowCriterion, i) => (
              <RowCells
                key={`row-${rowCriterion.key}`}
                index={i}
                label={rowCriterion.key}
                title={rowCriterion.label}
                upper={upper}
                onChange={onChange}
              />
            ))}
          </div>

          <button className="spk-reset" type="button" onClick={onReset} disabled={isDefault}>
            <RotateCcw size={13} strokeWidth={2.2} />
            Kembalikan ke bobot acuan
          </button>
        </div>

        <div className="spk-weights">
          <div className="spk-subtitle">Bobot kriteria hasil AHP</div>
          <ul className="spk-weight-list">
            {CRITERIA.map((criterion, i) => (
              <li key={criterion.key} className="spk-weight-item">
                <div className="spk-weight-top">
                  <span className="spk-weight-name">
                    <span className="spk-weight-code">{criterion.key}</span>
                    {criterion.short}
                    <span className={`spk-type spk-type-${criterion.type}`}>
                      {criterion.type === 'cost' ? 'cost' : 'benefit'}
                    </span>
                  </span>
                  <span className="spk-weight-value">{formatAngkaID(ahp.weights[i], 3)}</span>
                </div>
                <div className="spk-weight-track">
                  <div
                    className="spk-weight-fill"
                    style={{ width: `${(ahp.weights[i] / maxWeight) * 100}%` }}
                  />
                </div>
                <p className="spk-weight-reason">{criterion.reason}</p>
              </li>
            ))}
          </ul>

          <div className={`spk-consistency ${ahp.consistent ? 'ok' : 'bad'}`}>
            {ahp.consistent
              ? <CheckCircle2 size={17} strokeWidth={2.2} />
              : <AlertTriangle size={17} strokeWidth={2.2} />}
            <div>
              <strong>
                CR = {formatAngkaID(ahp.cr, 4)} {ahp.consistent ? 'konsisten' : 'tidak konsisten'}
              </strong>
              <span>
                &lambda;maks {formatAngkaID(ahp.lambdaMax, 4)} &middot; CI {formatAngkaID(ahp.ci, 4)} &middot; RI 0,90
                {ahp.consistent
                  ? ' — CR di bawah 0,1 sehingga bobot dapat dipakai pada TOPSIS.'
                  : ' — CR di atas 0,1, perbandingan perlu ditinjau ulang sebelum dipakai.'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="card-insight">
        Bobot acuan disusun mengikuti Permenkes Nomor 19 Tahun 2024 yang menempatkan Puskesmas sebagai fasilitas pelayanan
        tingkat pertama, sehingga <strong>persentase Puskesmas tanpa dokter</strong> diberi kepentingan tertinggi.
        Nilai perbandingan dapat diubah untuk melihat pengaruhnya terhadap peringkat.
      </div>
    </div>
  );
}

interface RowProps {
  index: number;
  label: string;
  title: string;
  upper: Record<string, number>;
  onChange: (key: string, value: number) => void;
}

function RowCells({ index, label, title, upper, onChange }: RowProps) {
  return (
    <>
      <div className="spk-matrix-head spk-matrix-row-head" title={title}>{label}</div>
      {CRITERIA.map((_, j) => {
        if (index === j) {
          return <div key={j} className="spk-cell spk-cell-diag">1</div>;
        }

        if (index < j) {
          const value = upper[`${index}-${j}`] ?? 1;
          return (
            <div key={j} className="spk-cell">
              <select
                className="spk-cell-select"
                value={String(value)}
                aria-label={`Perbandingan ${label} terhadap ${CRITERIA[j].key}`}
                onChange={event => onChange(`${index}-${j}`, Number(event.target.value))}
              >
                {SAATY_SCALE.map(option => (
                  <option key={option} value={String(option)}>{formatSaaty(option)}</option>
                ))}
              </select>
            </div>
          );
        }

        const mirrored = upper[`${j}-${index}`] ?? 1;
        return (
          <div key={j} className="spk-cell spk-cell-mirror">
            {formatSaaty(1 / mirrored)}
          </div>
        );
      })}
    </>
  );
}
