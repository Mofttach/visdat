import { useEffect, useMemo, useState } from 'react';
import { useDashboard } from '../lib/useData';
import {
  classifyQuadrant,
  median,
  nationalAggregates,
  type QuadrantLabel,
} from '../lib/metrics';
import {
  DEFAULT_MATRIX,
  computeAhp,
  computeTopsis,
  matrixFromUpper,
  upperFromMatrix,
} from '../lib/spk';
import SPKHero from '../components/SPKHero';
import SPKMetodologi from '../components/SPKMetodologi';
import SPKBobotPanel from '../components/SPKBobotPanel';
import SPKPeringkatChart from '../components/SPKPeringkatChart';
import SPKPerbandingan from '../components/SPKPerbandingan';
import SPKTabelPeringkat from '../components/SPKTabelPeringkat';
import SPKRekomendasi from '../components/SPKRekomendasi';
import Footer from '../components/Footer';

const DEFAULT_UPPER = upperFromMatrix(DEFAULT_MATRIX);

export default function SPKPage() {
  const { allData, tahun } = useDashboard();
  const [upper, setUpper] = useState<Record<string, number>>(DEFAULT_UPPER);

  useEffect(() => {
    document.title = 'Sistem Pendukung Keputusan Penempatan Dokter | AHP-TOPSIS';
    return () => {
      document.title = 'Disparitas Dokter dan Akses Puskesmas Indonesia';
    };
  }, []);

  // The ranking always covers every province in the selected year, independent
  // of the region filter used by the visualisation dashboard.
  const yearRows = useMemo(
    () => allData.filter(row => row.tahun === tahun),
    [allData, tahun]
  );

  const ahp = useMemo(() => computeAhp(matrixFromUpper(upper)), [upper]);

  const isDefault = useMemo(
    () => Object.keys(DEFAULT_UPPER).every(key => upper[key] === DEFAULT_UPPER[key]),
    [upper]
  );

  // Quadrant labels reuse the dashboard thresholds so both views classify a
  // province identically before they are compared.
  const quadrants = useMemo(() => {
    const withRasio = yearRows.filter(row => row.rasio_dokter_100rb != null);
    const medianRasio = median(withRasio.map(row => row.rasio_dokter_100rb!));
    const nasionalPersen = nationalAggregates(yearRows).persenPuskesmasTanpaDokter ?? 0;

    const map = new Map<string, QuadrantLabel | null>();
    for (const row of yearRows) {
      map.set(
        row.provinsi,
        classifyQuadrant(
          row.rasio_dokter_100rb,
          row.persen_puskesmas_tanpa_dokter,
          medianRasio,
          nasionalPersen
        )
      );
    }
    return map;
  }, [yearRows]);

  const topsis = useMemo(
    () => computeTopsis(yearRows, ahp.weights, quadrants),
    [yearRows, ahp.weights, quadrants]
  );

  return (
    <main className="dashboard" id="spk-main">
      <SPKHero jumlahAlternatif={topsis.rows.length} />

      <div className="grid-row grid-full">
        <SPKMetodologi />
      </div>

      <div className="grid-row grid-full">
        <SPKBobotPanel
          upper={upper}
          onChange={(key, value) => setUpper(prev => ({ ...prev, [key]: value }))}
          onReset={() => setUpper(DEFAULT_UPPER)}
          ahp={ahp}
          isDefault={isDefault}
        />
      </div>

      <div className="grid-row grid-7-5">
        <SPKPeringkatChart rows={topsis.rows} />
        <SPKPerbandingan rows={topsis.rows} />
      </div>

      <div className="grid-row grid-full">
        <SPKTabelPeringkat rows={topsis.rows} excluded={topsis.excluded} tahun={tahun} />
      </div>

      <div className="grid-row grid-full">
        <SPKRekomendasi
          rows={topsis.rows}
          yearRows={yearRows}
          excluded={topsis.excluded}
          tahun={tahun}
        />
      </div>

      <Footer />
    </main>
  );
}
