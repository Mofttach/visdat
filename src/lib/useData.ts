/**
 * Data loading, parsing, filtering, and global state.
 */
import { useState, useEffect, useCallback, useMemo, createContext, useContext } from 'react';
import Papa from 'papaparse';
import type { ProvinceRow, Wilayah } from './metrics';
import { getWilayah } from './metrics';

// -- GeoJSON types --
interface GeoJSONFeature {
  type: 'Feature';
  properties: Record<string, string>;
  geometry: unknown;
}

export interface GeoJSONData {
  type: 'FeatureCollection';
  features: GeoJSONFeature[];
}

// -- Dashboard State --
export interface DashboardState {
  allData: ProvinceRow[];
  geoJson: GeoJSONData | null;
  tahun: number;
  wilayah: Wilayah;
  selectedProvinsi: string | null;
  setTahun: (y: number) => void;
  setWilayah: (w: Wilayah) => void;
  setSelectedProvinsi: (p: string | null) => void;
  filteredData: ProvinceRow[];
  loading: boolean;
  error: string | null;
  availableYears: number[];
}

const DashboardContext = createContext<DashboardState | null>(null);

export function useDashboard(): DashboardState {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error('useDashboard must be used within DashboardProvider');
  return ctx;
}

export { DashboardContext };

function parseCSV(text: string): ProvinceRow[] {
  const result = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: false,
  });

  return result.data.map(row => {
    const parse = (v: string | undefined) => {
      if (v === undefined || v === null || v.trim() === '') return null;
      const n = Number(v);
      return isNaN(n) ? null : n;
    };

    return {
      provinsi: (row.provinsi || '').trim(),
      tahun: Number(row.tahun),
      penduduk: parse(row.penduduk),
      jumlah_puskesmas: parse(row.jumlah_puskesmas) ?? 0,
      persen_puskesmas_tanpa_dokter: parse(row.persen_puskesmas_tanpa_dokter) ?? 0,
      jumlah_dokter_umum: parse(row.jumlah_dokter_umum) ?? 0,
      jumlah_dokter_spesialis: parse(row.jumlah_dokter_spesialis) ?? 0,
      jumlah_dokter_total: parse(row.jumlah_dokter_total) ?? 0,
      rasio_dokter_100rb: parse(row.rasio_dokter_100rb),
      rasio_puskesmas_100rb: parse(row.rasio_puskesmas_100rb),
      dokter_per_puskesmas: parse(row.dokter_per_puskesmas),
    } as ProvinceRow;
  });
}

export function useDashboardState(): DashboardState {
  const [allData, setAllData] = useState<ProvinceRow[]>([]);
  const [geoJson, setGeoJson] = useState<GeoJSONData | null>(null);
  const [tahun, setTahun] = useState(2024);
  const [wilayah, setWilayah] = useState<Wilayah>('Semua');
  const [selectedProvinsi, setSelectedProvinsi] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [csvRes, geoRes] = await Promise.all([
          fetch('/data.csv'),
          fetch('/indonesia-38-provinces.geojson'),
        ]);

        if (!csvRes.ok || !geoRes.ok) {
          throw new Error('Data source request failed');
        }

        const csvText = await csvRes.text();
        const geoData = await geoRes.json();

        if (!cancelled) {
          setAllData(parseCSV(csvText));
          setGeoJson(geoData as GeoJSONData);
          setError(null);
          setLoading(false);
        }
      } catch (err) {
        console.error('Failed to load data:', err);
        if (!cancelled) {
          setError('Data dashboard tidak dapat dimuat');
          setLoading(false);
        }
      }
    }

    load();
    return () => { cancelled = true; };
  }, []);

  const availableYears = useMemo(() => {
    const years = [...new Set(allData.map(r => r.tahun))];
    return years.sort((a, b) => a - b);
  }, [allData]);

  const filteredData = useMemo(() => {
    let data = allData.filter(r => r.tahun === tahun);
    if (wilayah !== 'Semua') {
      data = data.filter(r => getWilayah(r.provinsi) === wilayah);
    }
    return data;
  }, [allData, tahun, wilayah]);

  const handleSetSelectedProvinsi = useCallback((p: string | null) => {
    setSelectedProvinsi(prev => prev === p ? null : p);
  }, []);

  return {
    allData,
    geoJson,
    tahun,
    wilayah,
    selectedProvinsi,
    setTahun,
    setWilayah,
    setSelectedProvinsi: handleSetSelectedProvinsi,
    filteredData,
    loading,
    error,
    availableYears,
  };
}
