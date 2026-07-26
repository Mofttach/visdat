import { NavLink } from 'react-router-dom';
import { Cross } from 'lucide-react';

const LINKS = [
  { to: '/', label: 'Dashboard Visualisasi', end: true },
  { to: '/spk', label: 'Sistem Pendukung Keputusan', end: false },
];

export default function Navbar() {
  return (
    <nav className="navbar" aria-label="Navigasi utama">
      <a className="navbar-brand" href="/">
        <span className="navbar-mark" aria-hidden="true">
          <Cross size={19} strokeWidth={2.2} />
        </span>
        <span className="navbar-brand-copy">
          <span className="navbar-brand-title">Disparitas Dokter dan Akses Puskesmas</span>
          <span className="navbar-brand-sub">BPS dan Kemenkes SISDMK, 2021 sampai 2024</span>
        </span>
      </a>

      <div className="navbar-links">
        {LINKS.map(link => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            className={({ isActive }) => `navbar-link ${isActive ? 'active' : ''}`}
          >
            {link.label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
