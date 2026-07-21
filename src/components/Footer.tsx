export default function Footer() {
  return (
    <footer className="footer" id="footer">
      <p>
        Sumber data: <strong>BPS</strong> dan <strong>Kemenkes SISDMK</strong>, 2021 sampai 2024.
      </p>
      <p>
        Catatan: Persentase Puskesmas tanpa dokter digunakan sebagai proxy akses layanan kesehatan primer.
      </p>
      <p>
        Dashboard dikembangkan untuk visualisasi data ketersediaan dokter dan pemerataan layanan primer di Indonesia.
      </p>
      <p style={{ marginTop: '8px', fontSize: '0.65rem' }}>
        Dibangun dengan React, ECharts, dan TypeScript. Data terakhir diperbarui pada 2024.
      </p>
    </footer>
  );
}
