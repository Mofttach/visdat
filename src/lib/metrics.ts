/**
 * Metrics, national aggregates, quadrant classification, and Indonesian number formatting.
 */

export interface ProvinceRow {
  provinsi: string;
  tahun: number;
  penduduk: number | null;
  jumlah_puskesmas: number;
  persen_puskesmas_tanpa_dokter: number;
  jumlah_dokter_umum: number;
  jumlah_dokter_spesialis: number;
  jumlah_dokter_total: number;
  rasio_dokter_100rb: number | null;
  rasio_puskesmas_100rb: number | null;
  dokter_per_puskesmas: number | null;
}

export type Wilayah = 'Semua' | 'Barat' | 'Tengah' | 'Timur';

export type QuadrantLabel = 'Relatif Baik' | 'Prioritas Penempatan' | 'Evaluasi Distribusi' | 'Jumlah Terbatas';

// Region classification
const BARAT = [
  'Aceh', 'Sumatera Utara', 'Sumatera Barat', 'Riau', 'Jambi',
  'Sumatera Selatan', 'Bengkulu', 'Lampung', 'Kepulauan Bangka Belitung',
  'Kepulauan Riau', 'DKI Jakarta', 'Jawa Barat', 'Jawa Tengah',
  'Daerah Istimewa Yogyakarta', 'Jawa Timur', 'Banten'
];

const TENGAH = [
  'Bali', 'Nusa Tenggara Barat', 'Nusa Tenggara Timur',
  'Kalimantan Barat', 'Kalimantan Tengah', 'Kalimantan Selatan',
  'Kalimantan Timur', 'Kalimantan Utara',
  'Sulawesi Utara', 'Sulawesi Tengah', 'Sulawesi Selatan',
  'Sulawesi Tenggara', 'Gorontalo', 'Sulawesi Barat'
];

const TIMUR = [
  'Maluku', 'Maluku Utara', 'Papua', 'Papua Barat',
  'Papua Selatan', 'Papua Tengah', 'Papua Pegunungan', 'Papua Barat Daya'
];

export function getWilayah(provinsi: string): 'Barat' | 'Tengah' | 'Timur' {
  if (BARAT.includes(provinsi)) return 'Barat';
  if (TENGAH.includes(provinsi)) return 'Tengah';
  return 'Timur';
}

/**
 * Gini coefficient from an array of non-negative values.
 * Returns a value between 0 (perfect equality) and 1 (maximum inequality).
 */
export function giniCoefficient(values: number[]): number {
  const n = values.length;
  if (n < 2) return 0;

  const sorted = [...values].sort((a, b) => a - b);
  let sumOfDiffs = 0;
  let totalSum = 0;

  for (let i = 0; i < n; i++) {
    totalSum += sorted[i];
    sumOfDiffs += (2 * (i + 1) - n - 1) * sorted[i];
  }

  if (totalSum === 0) return 0;
  return sumOfDiffs / (n * totalSum);
}

/**
 * National aggregates for a given year, weighted by population.
 */
export function nationalAggregates(rows: ProvinceRow[]) {
  let totalDokter = 0;
  let totalDokterUmum = 0;
  let totalDokterSpesialis = 0;
  let totalPenduduk = 0;
  let totalPuskesmas = 0;
  let puskesmasTanpaDokterWeighted = 0;
  let puskesmasTanpaDokterCount = 0;

  for (const r of rows) {
    totalDokter += r.jumlah_dokter_total;
    totalDokterUmum += r.jumlah_dokter_umum;
    totalDokterSpesialis += r.jumlah_dokter_spesialis;
    totalPuskesmas += r.jumlah_puskesmas;

    // Weighted by puskesmas count for national %
    puskesmasTanpaDokterWeighted += (r.persen_puskesmas_tanpa_dokter / 100) * r.jumlah_puskesmas;
    puskesmasTanpaDokterCount += r.jumlah_puskesmas;

    if (r.penduduk != null) {
      totalPenduduk += r.penduduk;
    }
  }

  const rasioNasional = totalPenduduk > 0 ? (totalDokter / totalPenduduk) * 100000 : null;
  const persenPuskesmasTanpaDokter = puskesmasTanpaDokterCount > 0
    ? (puskesmasTanpaDokterWeighted / puskesmasTanpaDokterCount) * 100
    : null;

  // Gini of rasio_dokter_100rb
  const validRasio = rows.filter(r => r.rasio_dokter_100rb != null).map(r => r.rasio_dokter_100rb!);
  const gini = giniCoefficient(validRasio);

  const belowHundred = rows.filter(r => r.rasio_dokter_100rb != null && r.rasio_dokter_100rb < 100);

  // Most deficit province
  const withRasio = rows.filter(r => r.rasio_dokter_100rb != null);
  const mostDeficit = withRasio.length > 0
    ? withRasio.reduce((min, r) => (r.rasio_dokter_100rb! < min.rasio_dokter_100rb! ? r : min))
    : null;

  // Disparity index: highest / lowest
  const maxRasio = withRasio.length > 0 ? Math.max(...withRasio.map(r => r.rasio_dokter_100rb!)) : 0;
  const minRasio = withRasio.length > 0 ? Math.min(...withRasio.map(r => r.rasio_dokter_100rb!)) : 0;
  const disparityIndex = minRasio > 0 ? maxRasio / minRasio : 0;

  return {
    totalDokter,
    totalDokterUmum,
    totalDokterSpesialis,
    totalPenduduk,
    totalPuskesmas,
    rasioNasional,
    persenPuskesmasTanpaDokter,
    gini,
    belowHundredCount: belowHundred.length,
    mostDeficit,
    disparityIndex,
    maxRasio,
    minRasio,
  };
}

/**
 * Compute disparity time series (for all available years).
 */
export function disparityTimeSeries(allRows: ProvinceRow[], years: number[]) {
  return years.map(y => {
    const rows = allRows.filter(r => r.tahun === y);
    const agg = nationalAggregates(rows);
    return {
      tahun: y,
      gini: agg.gini,
      disparityIndex: agg.disparityIndex,
      rasioNasional: agg.rasioNasional,
      persenPuskesmasTanpaDokter: agg.persenPuskesmasTanpaDokter,
      maxRasio: agg.maxRasio,
      minRasio: agg.minRasio,
    };
  });
}

/**
 * Classify province into quadrant based on thresholds.
 */
export function classifyQuadrant(
  rasio: number | null,
  persenTanpaDokter: number,
  medianRasio: number,
  nasionalPersen: number
): QuadrantLabel | null {
  if (rasio == null) return null;

  const highRasio = rasio >= medianRasio;
  const goodAccess = persenTanpaDokter <= nasionalPersen;

  if (highRasio && goodAccess) return 'Relatif Baik';
  if (!highRasio && !goodAccess) return 'Prioritas Penempatan';
  if (highRasio && !goodAccess) return 'Evaluasi Distribusi';
  return 'Jumlah Terbatas';
}

/**
 * Compute median of an array of numbers.
 */
export function median(arr: number[]): number {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Format number Indonesian style: dot for thousands, comma for decimals.
 * Example: 1234567.89 becomes "1.234.567,89"
 */
export function formatAngkaID(n: number, decimals = 0): string {
  const fixed = n.toFixed(decimals);
  const [intPart, decPart] = fixed.split('.');
  const formatted = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return decPart ? `${formatted},${decPart}` : formatted;
}

/**
 * Format large number with abbreviation: 1.6 jt, 234 rb
 */
export function formatAngkaRingkas(n: number): string {
  if (n >= 1_000_000) {
    return formatAngkaID(n / 1_000_000, 1) + ' jt';
  }
  if (n >= 1_000) {
    return formatAngkaID(n / 1_000, 1) + ' rb';
  }
  return formatAngkaID(n, 0);
}

/**
 * Gini specifically for dokter umum and spesialis separately across provinces.
 */
export function giniByProfession(rows: ProvinceRow[]) {
  const withPop = rows.filter(r => r.penduduk != null && r.penduduk > 0);
  
  const rasioUmum = withPop.map(r => (r.jumlah_dokter_umum / r.penduduk!) * 100000);
  const rasioSpesialis = withPop.map(r => (r.jumlah_dokter_spesialis / r.penduduk!) * 100000);

  return {
    giniUmum: giniCoefficient(rasioUmum),
    giniSpesialis: giniCoefficient(rasioSpesialis),
  };
}
