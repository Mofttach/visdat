/**
 * AHP-TOPSIS decision support engine.
 *
 * AHP turns a pairwise comparison matrix into criteria weights and reports
 * the consistency ratio. TOPSIS then ranks provinces by their closeness to
 * the ideal solution using those weights.
 */

import type { ProvinceRow, QuadrantLabel } from './metrics';

export type CriterionKey = 'C1' | 'C2' | 'C3' | 'C4';

export interface Criterion {
  key: CriterionKey;
  label: string;
  short: string;
  unit: string;
  type: 'cost' | 'benefit';
  reason: string;
}

/**
 * Criteria are read as "urgency of doctor placement". A cost criterion means a
 * lower raw value pushes the province up the priority list.
 */
export const CRITERIA: Criterion[] = [
  {
    key: 'C1',
    label: 'Rasio dokter per 100.000 penduduk',
    short: 'Rasio dokter',
    unit: 'per 100 rb',
    type: 'cost',
    reason: 'Semakin rendah rasio dokter, semakin mendesak penambahan dokter.',
  },
  {
    key: 'C2',
    label: 'Persentase Puskesmas tanpa dokter',
    short: '% tanpa dokter',
    unit: '%',
    type: 'benefit',
    reason: 'Semakin tinggi persentase, semakin mendesak karena layanan primer kosong.',
  },
  {
    key: 'C3',
    label: 'Rasio Puskesmas per 100.000 penduduk',
    short: 'Rasio Puskesmas',
    unit: 'per 100 rb',
    type: 'cost',
    reason: 'Semakin rendah kerapatan fasilitas, semakin terbatas akses layanan primer.',
  },
  {
    key: 'C4',
    label: 'Dokter per Puskesmas',
    short: 'Dokter/Puskesmas',
    unit: 'orang/unit',
    type: 'cost',
    reason: 'Semakin sedikit dokter tiap fasilitas, semakin mendesak redistribusi.',
  },
];

/** Saaty random index for matrix order n (index 0 unused). */
const RANDOM_INDEX = [0, 0, 0, 0.58, 0.9, 1.12, 1.24, 1.32, 1.41, 1.45, 1.49];

/**
 * Default pairwise matrix derived from Permenkes 19/2024 and the criteria
 * review in the report: C2 is the most important criterion because it measures
 * doctor absence directly at the primary care facility, C1 follows as the
 * standard sufficiency indicator, C4 outranks C3 because it speaks about
 * doctors rather than facility density.
 */
export const DEFAULT_MATRIX: number[][] = [
  [1, 1 / 2, 3, 2],
  [2, 1, 5, 3],
  [1 / 3, 1 / 5, 1, 1 / 2],
  [1 / 2, 1 / 3, 2, 1],
];

/** Saaty 1-9 scale plus reciprocals, used by the matrix editor. */
export const SAATY_SCALE: number[] = [
  1 / 9, 1 / 8, 1 / 7, 1 / 6, 1 / 5, 1 / 4, 1 / 3, 1 / 2,
  1,
  2, 3, 4, 5, 6, 7, 8, 9,
];

/** Render a Saaty value as "1/5" or "5" for display. */
export function formatSaaty(value: number): string {
  if (value >= 1) return String(Math.round(value));
  return `1/${Math.round(1 / value)}`;
}

export interface AhpResult {
  /** Priority weight per criterion, summing to 1. */
  weights: number[];
  /** Column-normalised matrix, kept for the calculation trace in the UI. */
  normalized: number[][];
  lambdaMax: number;
  ci: number;
  cr: number;
  consistent: boolean;
}

/**
 * Compute AHP weights via column normalisation and row averaging, then derive
 * the consistency ratio. CR <= 0.1 means the judgements are acceptable.
 */
export function computeAhp(matrix: number[][]): AhpResult {
  const n = matrix.length;

  const colSums = Array.from({ length: n }, (_, j) =>
    matrix.reduce((total, row) => total + row[j], 0)
  );

  const normalized = matrix.map(row =>
    row.map((value, j) => (colSums[j] === 0 ? 0 : value / colSums[j]))
  );

  const weights = normalized.map(row => row.reduce((total, value) => total + value, 0) / n);

  // lambda_max is the average of (A*w)_i / w_i across criteria.
  const weightedSums = matrix.map(row =>
    row.reduce((total, value, j) => total + value * weights[j], 0)
  );
  const ratios = weightedSums.map((sum, i) => (weights[i] === 0 ? 0 : sum / weights[i]));
  const lambdaMax = ratios.reduce((total, value) => total + value, 0) / n;

  const ci = n > 1 ? (lambdaMax - n) / (n - 1) : 0;
  const ri = RANDOM_INDEX[n] ?? 1.49;
  const cr = ri === 0 ? 0 : ci / ri;

  return {
    weights,
    normalized,
    lambdaMax,
    ci,
    cr,
    consistent: cr <= 0.1,
  };
}

/** Build a full reciprocal matrix from the upper triangle values. */
export function matrixFromUpper(upper: Record<string, number>, n = 4): number[][] {
  const matrix = Array.from({ length: n }, () => Array.from({ length: n }, () => 1));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const value = upper[`${i}-${j}`] ?? 1;
      matrix[i][j] = value;
      matrix[j][i] = 1 / value;
    }
  }
  return matrix;
}

/** Extract the upper triangle of a matrix into the editor's keyed shape. */
export function upperFromMatrix(matrix: number[][]): Record<string, number> {
  const upper: Record<string, number> = {};
  for (let i = 0; i < matrix.length; i++) {
    for (let j = i + 1; j < matrix.length; j++) {
      upper[`${i}-${j}`] = matrix[i][j];
    }
  }
  return upper;
}

export interface TopsisRow {
  provinsi: string;
  /** Raw criteria values in CRITERIA order. */
  values: number[];
  normalized: number[];
  weighted: number[];
  /** Distance to the positive ideal solution. */
  dPlus: number;
  /** Distance to the negative ideal solution. */
  dMinus: number;
  /** Closeness coefficient; higher means higher placement priority. */
  preference: number;
  rank: number;
  quadrant: QuadrantLabel | null;
}

export interface TopsisResult {
  rows: TopsisRow[];
  idealPositive: number[];
  idealNegative: number[];
  /** Provinces dropped because a criterion value was missing. */
  excluded: string[];
}

/** Pull the four criteria values off a province row, or null when incomplete. */
function criteriaValues(row: ProvinceRow): number[] | null {
  const values = [
    row.rasio_dokter_100rb,
    row.persen_puskesmas_tanpa_dokter,
    row.rasio_puskesmas_100rb,
    row.dokter_per_puskesmas,
  ];
  return values.every(value => value != null && Number.isFinite(value))
    ? (values as number[])
    : null;
}

/**
 * Rank provinces with TOPSIS: vector normalisation, weighting, ideal solutions,
 * Euclidean distances, then the closeness coefficient.
 */
export function computeTopsis(
  rows: ProvinceRow[],
  weights: number[],
  quadrants: Map<string, QuadrantLabel | null> = new Map()
): TopsisResult {
  const usable: { provinsi: string; values: number[] }[] = [];
  const excluded: string[] = [];

  for (const row of rows) {
    const values = criteriaValues(row);
    if (values) {
      usable.push({ provinsi: row.provinsi, values });
    } else {
      excluded.push(row.provinsi);
    }
  }

  if (usable.length === 0) {
    return { rows: [], idealPositive: [], idealNegative: [], excluded };
  }

  const criteriaCount = CRITERIA.length;

  // Step 1: vector normalisation per criterion column.
  const divisors = Array.from({ length: criteriaCount }, (_, j) => {
    const sumOfSquares = usable.reduce((total, item) => total + item.values[j] ** 2, 0);
    return Math.sqrt(sumOfSquares);
  });

  const normalizedRows = usable.map(item =>
    item.values.map((value, j) => (divisors[j] === 0 ? 0 : value / divisors[j]))
  );

  // Step 2: weight the normalised matrix.
  const weightedRows = normalizedRows.map(row =>
    row.map((value, j) => value * (weights[j] ?? 0))
  );

  // Step 3: ideal solutions follow the criterion type. Priority here means
  // "most in need", so a cost criterion is best at its minimum.
  const idealPositive: number[] = [];
  const idealNegative: number[] = [];

  for (let j = 0; j < criteriaCount; j++) {
    const column = weightedRows.map(row => row[j]);
    const max = Math.max(...column);
    const min = Math.min(...column);
    if (CRITERIA[j].type === 'benefit') {
      idealPositive.push(max);
      idealNegative.push(min);
    } else {
      idealPositive.push(min);
      idealNegative.push(max);
    }
  }

  // Steps 4 and 5: Euclidean distances and the closeness coefficient.
  const scored: TopsisRow[] = usable.map((item, index) => {
    const weighted = weightedRows[index];

    const dPlus = Math.sqrt(
      weighted.reduce((total, value, j) => total + (value - idealPositive[j]) ** 2, 0)
    );
    const dMinus = Math.sqrt(
      weighted.reduce((total, value, j) => total + (value - idealNegative[j]) ** 2, 0)
    );

    const denominator = dPlus + dMinus;

    return {
      provinsi: item.provinsi,
      values: item.values,
      normalized: normalizedRows[index],
      weighted,
      dPlus,
      dMinus,
      preference: denominator === 0 ? 0 : dMinus / denominator,
      rank: 0,
      quadrant: quadrants.get(item.provinsi) ?? null,
    };
  });

  scored.sort((a, b) => b.preference - a.preference);
  scored.forEach((row, index) => {
    row.rank = index + 1;
  });

  return { rows: scored, idealPositive, idealNegative, excluded };
}

/**
 * Kendall's tau-b between two rankings of the same provinces, used to compare
 * the TOPSIS order against the quadrant classification.
 */
export function kendallTau(a: number[], b: number[]): number {
  const n = a.length;
  if (n < 2) return 0;

  let concordant = 0;
  let discordant = 0;
  let tiesA = 0;
  let tiesB = 0;

  for (let i = 0; i < n - 1; i++) {
    for (let j = i + 1; j < n; j++) {
      const diffA = a[i] - a[j];
      const diffB = b[i] - b[j];
      const product = Math.sign(diffA) * Math.sign(diffB);

      if (diffA === 0 && diffB === 0) continue;
      if (diffA === 0) { tiesA++; continue; }
      if (diffB === 0) { tiesB++; continue; }

      if (product > 0) concordant++;
      else discordant++;
    }
  }

  const denominator = Math.sqrt(
    (concordant + discordant + tiesA) * (concordant + discordant + tiesB)
  );

  return denominator === 0 ? 0 : (concordant - discordant) / denominator;
}
