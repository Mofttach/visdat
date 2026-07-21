# Brief Build — Dashboard "Disparitas Dokter dan Akses Puskesmas Indonesia"

Dokumen ini adalah spesifikasi lengkap untuk membangun sebuah dashboard visualisasi data. Berikan dokumen ini bersama dua berkas: `data.csv` dan `indonesia-38-provinces.geojson`.

Tujuan utama: dashboard yang **berargumen**, bukan tumpukan chart. Setiap panel harus menjawab satu pertanyaan dan menampilkan satu insight. Jika sebuah chart tidak mengubah cara pembaca memahami masalah, chart itu dibuang.

---

## 1. Konteks dan Tesis

Judul: **Disparitas Dokter dan Akses Puskesmas Indonesia**

Tesis yang harus dibela oleh seluruh dashboard, dalam satu kalimat:

> Rata-rata provinsi menipu. Punya dokter di atas kertas belum tentu rakyat bisa bertemu dokter, dan jurang ketimpangannya didorong oleh profesi tertentu.

Audiens: pengambil kebijakan SDM kesehatan dan publik terdidik. Gaya: eksplanatif dan berorientasi keputusan.

Alur cerita (harus tercermin di urutan panel dari atas ke bawah):
1. Pembuka: gambaran ketersediaan dokter yang sudah diduga (ada yang banyak, ada yang sedikit).
2. Twist waktu: secara nasional membaik, tapi jurangnya menutup atau melebar?
3. Konteks ruang: di mana persoalannya di peta.
4. Titik balik: rasio yang tampak cukup ternyata tidak menjamin akses. Ini panel utama.
5. Penutup: ketimpangan ini didorong profesi apa, arah intervensi.

---

## 2. Prinsip Desain Wajib (agar tidak jadi tumpukan chart)

1. **Satu chart, satu pertanyaan.** Tiap panel punya judul pertanyaan dan satu kalimat insight di bawahnya, bukan sekadar label. Contoh buruk: "Rasio Dokter per Provinsi". Contoh baik: "Rasio dokter membaik secara nasional, tapi 5 provinsi timur masih di bawah separuh standar WHO".
2. **Hierarki jelas.** Panel titik balik (quadrant) adalah bintang, ukurannya paling besar dan paling menonjol. KPI di atas berukuran angka besar. Sisanya mendukung, bukan bersaing.
3. **Encoding konsisten.** Warna yang sama selalu berarti hal yang sama di semua panel. Kuantitatif memakai satu gradasi petrol. Kondisi "alarm" (di bawah standar, akses buruk) memakai satu aksen hangat. Kategori (umum vs spesialis) memakai palet kualitatif aman buta warna.
4. **Beri makna lewat garis acuan.** Selalu tampilkan garis standar WHO (1 dokter per 1.000 penduduk = 100 per 100.000) di chart rasio, supaya angka punya konteks.
5. **Ruang kosong dan pengelompokan (Gestalt).** Jangan padat. Kelompokkan panel yang berkaitan, beri jarak antar kelompok.
6. **Yang dibuang.** Tidak ada pie chart, tidak ada 3D, tidak ada chart yang mengulang data yang sama. Kolom `dokter_per_puskesmas` TIDAK dipakai sebagai ukuran akses (menyesatkan, karena dokter rumah sakit ikut terhitung). Ukuran akses satu-satunya adalah `persen_puskesmas_tanpa_dokter`.
7. **Angka sebagai focal point.** KPI ditulis besar dengan singkatan yang wajar (1,6 jt, bukan 1.647.071 di kartu ringkas). Format angka gaya Indonesia (titik ribuan, koma desimal).

---

## 3. Data

### 3.1 `data.csv`
Satu baris untuk satu provinsi per tahun (2021 sampai 2024). Total 144 baris (34 provinsi untuk 2021 dan 2022, 38 untuk 2023 dan 2024).

| Kolom | Tipe | Skala | Catatan |
|---|---|---|---|
| provinsi | teks | Nominal | Sudah sama persis dengan properti `PROVINSI` di GeoJSON |
| tahun | int | Interval | 2021, 2022, 2023, 2024 |
| penduduk | int | Rasio | Jiwa. Kosong untuk 4 provinsi baru Papua di 2023 dan 2024 |
| jumlah_puskesmas | int | Rasio | unit |
| persen_puskesmas_tanpa_dokter | float | Rasio | Persen. Ukuran akses utama |
| jumlah_dokter_umum | int | Rasio | orang |
| jumlah_dokter_spesialis | int | Rasio | orang |
| jumlah_dokter_total | int | Rasio | umum + spesialis |
| rasio_dokter_100rb | float | Rasio | Dokter per 100.000 penduduk. Kosong bila penduduk kosong |
| rasio_puskesmas_100rb | float | Rasio | Puskesmas per 100.000 penduduk |
| dokter_per_puskesmas | float | Rasio | JANGAN dipakai sebagai ukuran akses |

Nilai kosong (missing) harus ditangani rapi: jangan dianggap nol, jangan bikin chart error. Provinsi tanpa data untuk tahun terpilih cukup tidak ditampilkan atau ditandai abu dengan keterangan.

### 3.2 GeoJSON
`indonesia-38-provinces.geojson`, properti nama wilayah bernama `PROVINSI`. Nama di `data.csv` sudah diselaraskan, jadi join langsung berdasarkan nama.

### 3.3 Nilai turunan yang dihitung di dalam app (bukan di CSV)
- Agregat nasional per tahun (untuk KPI): total dokter, rata-rata tertimbang rasio, persen Puskesmas tanpa dokter nasional.
- **Indeks Gini** dari `rasio_dokter_100rb` antar provinsi per tahun (satu angka ketimpangan, 0 = merata, 1 = sangat timpang). Dipakai di KPI dan judul insight temporal.
- **Indeks disparitas** = rasio provinsi tertinggi dibagi terendah, per tahun (untuk panel temporal).
- **Klasifikasi kuadran** tiap provinsi (lihat panel 4).
- Jumlah provinsi di bawah standar WHO (rasio < 100 per 100.000).

---

## 4. Arsitektur Informasi dan Tata Letak

Satu halaman scroll, bukan banyak tab. Grid 12 kolom. Header lengket (sticky) di atas. Urutan dari atas ke bawah mengikuti alur cerita di bagian 1.

```
┌──────────────────────────────────────────────────────────────┐
│ HEADER (sticky)  logo + judul        [Tahun ▾] [Wilayah ▾]    │
├──────────────────────────────────────────────────────────────┤
│ KPI STRIP  5 kartu angka besar (masing-masing ~2.4 kolom)     │
├──────────────────────────────────────────────────────────────┤
│ A. PEMBUKA — Bar rasio dokter per provinsi (full width)       │
├───────────────────────────────┬──────────────────────────────┤
│ B. TWIST WAKTU (5 kolom)      │ C. PETA (7 kolom)            │
│ garis disparitas 2021-2024    │ choropleth, toggle metrik    │
├───────────────────────────────┴──────────────────────────────┤
│ D. TITIK BALIK — QUADRANT SCATTER (HERO, full width, tinggi)  │
│    paling besar, paling menonjol                              │
├───────────────────────────────┬──────────────────────────────┤
│ E. KOMPOSISI PROFESI (7 kolom)│ F. RINGKASAN INSIGHT (5 kol) │
├──────────────────────────────────────────────────────────────┤
│ FOOTER  sumber, catatan proxy, tim                            │
└──────────────────────────────────────────────────────────────┘
```

### Header (sticky)
Logo salib kesehatan + judul di kiri. Di kanan: dropdown **Tahun** (2021-2024, default 2024) dan **Wilayah** (Semua, Barat, Tengah, Timur). Tag sumber kecil. Semua panel bereaksi pada filter ini.

### KPI Strip (5 kartu angka besar, focal point)
Semua mengikuti tahun terpilih:
1. Rasio dokter nasional (per 100.000) + pembanding standar WHO.
2. Persentase Puskesmas tanpa dokter nasional (headline akses).
3. Provinsi paling defisit (nama + rasio).
4. Indeks Gini ketimpangan dokter (0-1).
5. Jumlah provinsi di bawah standar WHO.

### A. Pembuka — Bar chart (comparison), full width
- Pertanyaan: provinsi mana paling defisit dan surplus dokter?
- Bar horizontal `rasio_dokter_100rb` per provinsi, terurut. Garis acuan WHO (100 per 100.000) putus-putus. Bar di bawah standar diberi warna aksen hangat.
- Ukuran: lebar penuh, tinggi sedang. Ini pintu masuk, bukan klimaks.

### B. Twist waktu — Line/slope (temporal), 5 kolom
- Pertanyaan: nasional membaik, tapi jurangnya menutup atau melebar?
- Garis indeks disparitas (atau rasio provinsi tertinggi vs terendah) 2021 sampai 2024. Beri anotasi arah.
- Insight caption harus menyebut angka Gini awal vs akhir.

### C. Peta — Choropleth (geospatial), 7 kolom
- Pertanyaan: di mana persoalannya terkonsentrasi?
- Gradasi petrol berdasar `rasio_dokter_100rb`. Sediakan toggle untuk berganti metrik ke `persen_puskesmas_tanpa_dokter`. Tooltip: nama provinsi + nilai. Klik provinsi menyorotnya di semua panel.

### D. TITIK BALIK — Quadrant scatter (correlation), HERO, full width
Ini panel utama. Ukuran paling besar, paling tinggi, paling menonjol.
- Sumbu X: `rasio_dokter_100rb` (ketersediaan dokter).
- Sumbu Y: `persen_puskesmas_tanpa_dokter` (kegagalan akses).
- Ukuran gelembung: `penduduk`.
- Garis pembagi: X di median nasional (atau garis WHO), Y di persen nasional.
- Empat kuadran diberi label dan warna tint berbeda:
  - Rasio tinggi + akses baik = "Ideal".
  - Rasio rendah + akses buruk = "Krisis ganda".
  - **Rasio cukup + akses buruk = "Rata-rata menipu"**, disorot dengan aksen hangat. Ini bukti visual tesis.
  - Rasio rendah + akses relatif baik = "Tipis tapi merata".
- Tampilkan garis tren tipis. Provinsi yang jauh di atas garis tren (akses jauh lebih buruk dari yang diperkirakan oleh rasionya) diberi label nama.
- Insight caption: jika akses ditentukan murni oleh jumlah dokter, semua titik akan berbaris di satu garis. Kenyataannya menyebar, itulah buktinya.

### E. Komposisi profesi — Stacked/grouped bar (composition), 7 kolom
- Pertanyaan: ketimpangan ini didorong dokter umum atau spesialis?
- Bandingkan sebaran `jumlah_dokter_spesialis` vs `jumlah_dokter_umum`, atau Gini spesialis vs Gini umum. Tunjukkan bahwa spesialis jauh lebih terkonsentrasi.
- Palet kualitatif dua warna aman buta warna.

### F. Ringkasan insight — panel teks, 5 kolom
- Tiga sampai empat poin temuan utama dalam kalimat pendek, plus rekomendasi. Ini executive summary versi ringkas. Bukan chart.

### Footer
Sumber (BPS, Kemenkes SISDMK), catatan bahwa persen Puskesmas tanpa dokter adalah proxy akses, dan nama tim.

---

## 5. Interaktivitas (yang membedakan alat dari poster)

1. **Filter global Tahun dan Wilayah** di header, memengaruhi semua panel.
2. **Tooltip informatif** di setiap chart (nama provinsi dan nilai relevan, format Indonesia).
3. **Cross-highlight (drill-down):** klik satu provinsi di peta atau bar akan menyorot provinsi itu di semua panel lain. Ini nilai interaktivitas utama di rubrik.
4. **Toggle metrik pada peta** (rasio dokter atau persen Puskesmas tanpa dokter).
5. Transisi halus saat ganti tahun, tanpa animasi berlebihan.

---

## 6. Sistem Desain (tema seperti deck HTML kemarin)

Light mode, Petrol Blue dominan, banyak ruang kosong, kartu bersudut membulat dengan garis tipis.

Token warna:
```
--petrol:      #0F4C64   /* utama, judul, elemen penting */
--petrol-deep: #0A3A4D   /* teks judul gelap */
--teal:        #2E7F99   /* sekunder */
--teal-light:  #5AA7BE   /* gradasi terang */
--teal-pale:   #A9D0DC   /* gradasi paling terang untuk peta */
--tint:        #E9F2F5   /* latar kartu */
--line:        #C7DCE3   /* garis pembatas */
--ink:         #11303A   /* teks utama */
--muted:       #5E7A85   /* teks sekunder */
--paper:       #EEF5F7   /* latar halaman */
--amber:       #D9863A   /* aksen alarm, hemat: di bawah standar / akses buruk */
```
Gradasi peta dan chart kuantitatif: dari `--teal-pale` ke `--petrol` (terang = rendah, gelap = tinggi).
Kategori umum vs spesialis: `#0F4C64` dan `#D9863A` (aman buta warna).

Tipografi (Google Fonts):
- Display dan angka besar: **Space Grotesk** (600-700).
- Teks isi: **Inter** (400-500).
- Label kecil, eyebrow, tag sumber: **Space Mono**.

Ikon: lucide-react (atau Font Awesome). Ikon medis untuk KPI (stetoskop, rumah sakit, dokter, peta).

Gaya kartu: latar putih, `border: 1px solid var(--line)`, sudut membulat ~14px, bayangan sangat halus, judul pertanyaan di atas, insight caption di bawah.

---

## 7. Tech Stack (rekomendasi utama, beserta fungsinya)

Rekomendasi utama adalah aplikasi web statis, karena paling leluasa meniru estetika deck HTML dan menghasilkan tautan portofolio yang bagus. Tidak butuh server.

| Alat | Fungsi |
|---|---|
| **React + Vite** | Kerangka aplikasi dan build cepat. Mengatur state filter (tahun, wilayah, provinsi tersorot) |
| **TypeScript** | Keamanan tipe, opsional tapi disarankan |
| **Tailwind CSS** (atau CSS variables biasa) | Menata tampilan sesuai token desain di bagian 6 dengan cepat |
| **Apache ECharts** (via `echarts-for-react`) | Semua chart, terutama peta choropleth, quadrant, dan cross-highlight antar panel. Paling kuat untuk peta GeoJSON dan interaksi tertaut |
| **PapaParse** | Membaca `data.csv` di browser |
| **d3-scale / d3-array** (opsional) | Skala warna dan perhitungan Gini, kuantil, median |
| **lucide-react** | Ikon |
| **Vercel** (atau Netlify) | Deploy statis, menghasilkan tautan live untuk Milestone 3 dan portofolio. Sambungkan ke repo GitHub agar auto-deploy |

`data.csv` dan GeoJSON disimpan di folder `public/` (atau `src/data/`) lalu dimuat lewat fetch. Perhitungan Gini, agregat nasional, dan klasifikasi kuadran ditaruh di satu modul util (`src/lib/metrics.ts`).

### Alternatif (jika ingin sesuai proposal yang memakai Streamlit)
Streamlit + Plotly + pandas, deploy ke Streamlit Community Cloud. Lebih cepat dirakit dengan Python, tapi meniru estetika deck perlu suntikan CSS khusus dan hasilnya kurang leluasa. **Catatan penting:** proposal Milestone 1 menyebut Streamlit dan Plotly. Jika memilih stack web di atas, selaraskan satu baris tech stack di proposal agar konsisten saat dinilai.

---

## 8. Struktur Proyek yang Disarankan (untuk stack web)

```
/public
  data.csv
  indonesia-38-provinces.geojson
/src
  /components
    Header.tsx            (judul + filter global)
    KpiStrip.tsx          (5 kartu angka besar)
    BarRasio.tsx          (panel A)
    TrendDisparitas.tsx   (panel B)
    PetaChoropleth.tsx    (panel C)
    QuadrantScatter.tsx   (panel D, hero)
    KomposisiProfesi.tsx  (panel E)
    RingkasanInsight.tsx  (panel F)
    Footer.tsx
  /lib
    metrics.ts            (Gini, agregat, kuadran, format angka ID)
    theme.ts              (token warna, opsi ECharts dasar)
    useData.ts            (muat + parse CSV dan GeoJSON, state global)
  App.tsx
  index.css               (token desain, font)
```

---

## 9. Kriteria Selesai

- [ ] Lima kategori chart hadir: comparison (bar), temporal (garis disparitas), geospatial (peta), correlation (quadrant), composition (profesi).
- [ ] Panel quadrant adalah yang terbesar dan paling menonjol.
- [ ] Setiap panel punya judul pertanyaan dan satu kalimat insight, bukan sekadar label.
- [ ] Filter Tahun dan Wilayah berfungsi dan memengaruhi semua panel.
- [ ] Tooltip informatif dan cross-highlight antar panel berjalan.
- [ ] Peta terisi warna dengan benar (join nama provinsi ke GeoJSON berhasil).
- [ ] Palet lolos cek buta warna, maksimal 3-4 warna dominan, garis acuan WHO tampil.
- [ ] Missing value ditangani rapi, tidak ada chart yang error atau menampilkan nol palsu.
- [ ] Angka diformat gaya Indonesia. KPI memakai angka besar.
- [ ] Ter-deploy dan menghasilkan satu tautan publik.

---

## 10. Batasan Data yang Harus Dihormati

- Empat provinsi baru Papua (Selatan, Tengah, Pegunungan, Barat Daya) tidak punya data penduduk untuk 2023 dan 2024, sehingga rasionya kosong. Tampilkan sebagai tidak tersedia, jangan diisi nol atau angka karangan.
- 2021 dan 2022 hanya 34 provinsi (sebelum pemekaran). Peta dan chart harus menyesuaikan otomatis dengan tahun terpilih.
- `persen_puskesmas_tanpa_dokter` adalah proxy akses, sebutkan di footer.
- Jangan pernah mengarang atau menambal data yang tidak ada di `data.csv`.
