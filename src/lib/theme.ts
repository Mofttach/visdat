/**
 * ECharts base theme options and color scales.
 */

export const COLORS = {
  petrol:     '#075B70',
  petrolDeep: '#07384A',
  teal:       '#0E8EA6',
  tealLight:  '#35B7C8',
  tealPale:   '#C8F2F4',
  tint:       '#EAF8F5',
  line:       '#A6D9DE',
  ink:        '#0E3140',
  muted:      '#426675',
  faint:      '#FBFEFD',
  paper:      '#F5FCFA',
  amber:      '#C94F7C',
  amberLight: '#F8DDE8',
  white:      '#FFFFFF',
};

/** Gradient stops for choropleth from light low values to dark high values. */
export const CHOROPLETH_GRADIENT = [
  COLORS.tealPale,
  '#8EE3E5',
  COLORS.tealLight,
  COLORS.teal,
  COLORS.petrol,
];

/** Qualitative palette for umum vs spesialis (colorblind safe) */
export const PROFESSION_COLORS = {
  umum: COLORS.petrol,
  spesialis: COLORS.amber,
};

/** Quadrant colors */
export const QUADRANT_COLORS: Record<string, string> = {
  'Relatif Baik': COLORS.teal,
  'Prioritas Penempatan': '#B83F6D',
  'Evaluasi Distribusi': COLORS.amber,
  'Jumlah Terbatas': COLORS.tealLight,
};

/** Base ECharts option overrides */
export const ECHARTS_BASE = {
  textStyle: {
    fontFamily: "'Outfit', sans-serif",
    color: COLORS.ink,
    fontWeight: 500,
  },
  title: {
    textStyle: {
      fontFamily: "'Outfit', sans-serif",
      color: COLORS.petrolDeep,
      fontWeight: 600,
      fontSize: 14,
    },
  },
  tooltip: {
    backgroundColor: COLORS.white,
    borderColor: COLORS.line,
    borderWidth: 1,
    textStyle: {
      fontFamily: "'Outfit', sans-serif",
      color: COLORS.ink,
      fontSize: 12,
      fontWeight: 500,
    },
    extraCssText: 'box-shadow: 0 12px 26px rgba(7,91,112,0.12); border-radius: 8px; padding: 12px 16px;',
  },
  grid: {
    containLabel: true,
  },
  animationDuration: 600,
  animationEasing: 'cubicInOut' as const,
};

/**
 * Interpolate between two hex colors.
 */
export function interpolateColor(color1: string, color2: string, t: number): string {
  const hex = (c: string) => parseInt(c, 16);
  const r1 = hex(color1.slice(1, 3));
  const g1 = hex(color1.slice(3, 5));
  const b1 = hex(color1.slice(5, 7));
  const r2 = hex(color2.slice(1, 3));
  const g2 = hex(color2.slice(3, 5));
  const b2 = hex(color2.slice(5, 7));

  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);

  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}
