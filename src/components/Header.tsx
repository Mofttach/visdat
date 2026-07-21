import { useEffect, useMemo, useState } from 'react';
import { Cross, Search, X } from 'lucide-react';
import { useDashboard } from '../lib/useData';
import type { Wilayah } from '../lib/metrics';
import { getWilayah } from '../lib/metrics';

export default function Header() {
  const {
    allData,
    tahun,
    setTahun,
    wilayah,
    setWilayah,
    selectedProvinsi,
    setSelectedProvinsi,
    availableYears,
  } = useDashboard();
  const [searchText, setSearchText] = useState(selectedProvinsi ?? '');

  const provinsiOptions = useMemo(() => {
    const names = allData
      .filter(row => row.tahun === tahun)
      .filter(row => wilayah === 'Semua' || getWilayah(row.provinsi) === wilayah)
      .map(row => row.provinsi);
    return [...new Set(names)].sort((a, b) => a.localeCompare(b, 'id-ID'));
  }, [allData, tahun, wilayah]);

  useEffect(() => {
    setSearchText(selectedProvinsi ?? '');
  }, [selectedProvinsi]);

  useEffect(() => {
    if (selectedProvinsi && !provinsiOptions.includes(selectedProvinsi)) {
      setSelectedProvinsi(null);
    }
  }, [provinsiOptions, selectedProvinsi, setSelectedProvinsi]);

  const handleSearch = (value: string) => {
    setSearchText(value);
    const clean = value.trim();

    if (!clean) {
      setSelectedProvinsi(null);
      return;
    }

    const match = provinsiOptions.find(name => name.toLowerCase() === clean.toLowerCase());
    if (match && match !== selectedProvinsi) {
      setSelectedProvinsi(match);
    }
  };

  return (
    <header className="header" id="header">
      <div className="header-left">
        <div className="header-logo" aria-hidden="true">
          <Cross size={21} strokeWidth={2} />
        </div>
        <div className="header-copy">
          <h1 className="header-title">Disparitas Dokter dan Akses Puskesmas Indonesia</h1>
          <span className="header-source">BPS dan Kemenkes SISDMK, 2021 sampai 2024</span>
        </div>
      </div>
      <div className="header-right">
        <label className="header-control">
          <span className="header-label">Tahun</span>
          <select
            id="filter-tahun"
            className="header-select"
            value={tahun}
            onChange={event => setTahun(Number(event.target.value))}
          >
            {availableYears.map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </label>
        <label className="header-control">
          <span className="header-label">Wilayah</span>
          <select
            id="filter-wilayah"
            className="header-select"
            value={wilayah}
            onChange={event => setWilayah(event.target.value as Wilayah)}
          >
            <option value="Semua">Semua</option>
            <option value="Barat">Barat</option>
            <option value="Tengah">Tengah</option>
            <option value="Timur">Timur</option>
          </select>
        </label>
        <label className="header-control">
          <span className="header-label">Provinsi</span>
          <input
            className="header-input"
            list="province-options"
            value={searchText}
            placeholder="Cari provinsi"
            onChange={event => handleSearch(event.target.value)}
          />
          <datalist id="province-options">
            {provinsiOptions.map(name => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </label>
        <button
          className="icon-button"
          type="button"
          aria-label="Bersihkan sorotan provinsi"
          title="Bersihkan sorotan provinsi"
          onClick={() => setSelectedProvinsi(null)}
          disabled={!selectedProvinsi}
        >
          {selectedProvinsi ? <X size={17} strokeWidth={2} /> : <Search size={17} strokeWidth={2} />}
        </button>
      </div>
    </header>
  );
}
