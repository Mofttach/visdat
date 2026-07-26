import Header from '../components/Header';
import KpiStrip from '../components/KpiStrip';
import BarRasio from '../components/BarRasio';
import TrendDisparitas from '../components/TrendDisparitas';
import PetaChoropleth from '../components/PetaChoropleth';
import QuadrantScatter from '../components/QuadrantScatter';
import KomposisiProfesi from '../components/KomposisiProfesi';
import RingkasanInsight from '../components/RingkasanInsight';
import Footer from '../components/Footer';

export default function DashboardPage() {
  return (
    <>
      <Header />
      <main className="dashboard" id="dashboard-main">
        <section className="dashboard-brief" aria-labelledby="dashboard-brief-title">
          <div>
            <div className="section-eyebrow">Fokus analisis 2021 sampai 2024</div>
            <h1 id="dashboard-brief-title">Ketersediaan dokter perlu dibaca bersama kondisi Puskesmas</h1>
          </div>
          <p>
            Dashboard ini membandingkan rasio dokter per 100.000 penduduk dengan persentase
            Puskesmas tanpa dokter pada setiap provinsi. Tujuannya melihat apakah jumlah dokter
            yang relatif tinggi sudah diikuti pemerataan pada layanan primer.
          </p>
        </section>

        <KpiStrip />

        <div className="grid-row grid-full">
          <BarRasio />
        </div>

        <div className="grid-row grid-5-7">
          <TrendDisparitas />
          <PetaChoropleth />
        </div>

        <div className="grid-row grid-full">
          <QuadrantScatter />
        </div>

        <div className="grid-row grid-7-5">
          <KomposisiProfesi />
          <RingkasanInsight />
        </div>

        <Footer />
      </main>
    </>
  );
}
