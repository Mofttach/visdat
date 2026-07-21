from __future__ import annotations

from pathlib import Path

import pandas as pd
from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Inches, Pt

from build_report import (
    ASSETS,
    DATA_DIR,
    DICTIONARY_CSV,
    FONT,
    NAKES_PDF,
    TEMPLATE,
    add_page_number,
    add_picture,
    add_table,
    caption,
    clear_doc,
    configure_section,
    configure_styles,
    extract_logo,
    fmt_id,
    gini,
    median,
    prepare_data,
    render_pdf_pages,
    set_run_font,
    source_note,
    weighted_pct,
)


ROOT = Path(r"C:\Users\moftt\OneDrive\Documents\GitHub\visdat")
FINAL_DOCX = ROOT / "Laporan_Final_Project_Visualisasi_Data_Nakes_Revisi.docx"


def p(doc: Document, text: str = "", style: str = "Paragraph", align=None, bold: bool = False, size: float | None = None):
    paragraph = doc.add_paragraph(style=style)
    if align is not None:
        paragraph.alignment = align
    run = paragraph.add_run(text)
    set_run_font(run, size=size, bold=bold)
    return paragraph


def h(doc: Document, text: str, level: int = 1):
    paragraph = doc.add_paragraph(style=f"Heading {level}")
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER if level == 1 else WD_ALIGN_PARAGRAPH.LEFT
    paragraph.paragraph_format.page_break_before = False
    paragraph.paragraph_format.keep_with_next = True
    run = paragraph.add_run(text.upper() if level == 1 else text)
    set_run_font(run, size=12, bold=True)
    return paragraph


def numbered(doc: Document, items: list[str]):
    for idx, item in enumerate(items, start=1):
        paragraph = doc.add_paragraph(style="Paragraph")
        paragraph.paragraph_format.line_spacing = 1.5
        paragraph.paragraph_format.space_after = Pt(3)
        paragraph.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        run = paragraph.add_run(f"{idx}. {item}")
        set_run_font(run, size=12)


def equation(doc: Document, text: str):
    paragraph = doc.add_paragraph()
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    paragraph.paragraph_format.space_before = Pt(3)
    paragraph.paragraph_format.space_after = Pt(3)
    run = paragraph.add_run(text)
    run.font.name = "Cambria Math"
    run._element.get_or_add_rPr().get_or_add_rFonts().set(qn("w:ascii"), "Cambria Math")
    run._element.get_or_add_rPr().get_or_add_rFonts().set(qn("w:hAnsi"), "Cambria Math")
    run.font.size = Pt(12)
    return paragraph


def table_no_page_row_breaks(table):
    for row in table.rows:
        tr_pr = row._tr.get_or_add_trPr()
        cant_split = OxmlElement("w:cantSplit")
        tr_pr.append(cant_split)
    return table


def remove_last_empty_paragraph(doc: Document):
    if doc.paragraphs and not doc.paragraphs[-1].text.strip():
        element = doc.paragraphs[-1]._element
        element.getparent().remove(element)


def no_indent(paragraph):
    paragraph.paragraph_format.first_line_indent = None
    return paragraph


def configure_footers(doc: Document):
    for idx, section in enumerate(doc.sections):
        section.footer.is_linked_to_previous = False
        if idx == 0:
            section.different_first_page_header_footer = True
        footer = section.footer
        for paragraph in footer.paragraphs:
            paragraph.clear()
        footer_paragraph = footer.paragraphs[0] if footer.paragraphs else footer.add_paragraph()
        add_page_number(footer_paragraph)


def new_section(doc: Document, landscape: bool = False):
    section = doc.add_section(WD_SECTION.NEW_PAGE)
    configure_section(section, landscape=landscape)
    return section


def classify(row, med: float, national_pct: float):
    high_ratio = row["rasio_dokter_100rb"] >= med
    good_access = row["persen_puskesmas_tanpa_dokter"] <= national_pct
    if high_ratio and good_access:
        return "Relatif Baik"
    if not high_ratio and not good_access:
        return "Prioritas Penempatan"
    if high_ratio and not good_access:
        return "Evaluasi Distribusi"
    return "Jumlah Terbatas"


def set_page_break_before(paragraph):
    paragraph.paragraph_format.page_break_before = True


def build_doc():
    df, dictionary = prepare_data()
    logo = extract_logo()
    pdf_pages = render_pdf_pages()

    doc = Document(str(TEMPLATE))
    clear_doc(doc)
    configure_styles(doc)
    configure_section(doc.sections[0], landscape=False)

    y2024 = df[df["tahun"] == 2024].copy()
    total_dokter = int(y2024["jumlah_dokter_total"].fillna(0).sum())
    total_puskesmas = int(y2024["jumlah_puskesmas"].sum())
    total_penduduk = float(y2024["penduduk"].dropna().sum())
    rasio_nasional = total_dokter / total_penduduk * 100000
    pct_2024 = weighted_pct(y2024)
    unit_tanpa_dokter = total_puskesmas * pct_2024 / 100
    med_2024 = median(y2024["rasio_dokter_100rb"])
    gini_2024 = gini(y2024["rasio_dokter_100rb"])
    with_rasio = y2024.dropna(subset=["rasio_dokter_100rb"]).copy()
    with_rasio["kelompok"] = with_rasio.apply(lambda row: classify(row, med_2024, pct_2024), axis=1)
    counts = with_rasio["kelompok"].value_counts().to_dict()
    low = with_rasio.sort_values("rasio_dokter_100rb").iloc[0]
    high = with_rasio.sort_values("rasio_dokter_100rb", ascending=False).iloc[0]
    disparity = y2024["rasio_dokter_100rb"].max() / y2024["rasio_dokter_100rb"].min()
    top_pct = y2024.sort_values("persen_puskesmas_tanpa_dokter", ascending=False).head(6)

    # Cover
    title = p(
        doc,
        "LAPORAN FINAL PROJECT\nVISUALISASI DISPARITAS DOKTER DAN AKSES PUSKESMAS DI INDONESIA TAHUN 2021 SAMPAI 2024",
        style="Normal",
        align=WD_ALIGN_PARAGRAPH.CENTER,
        bold=True,
        size=14,
    )
    no_indent(title)
    for _ in range(2):
        doc.add_paragraph()
    logo_par = doc.add_paragraph()
    logo_par.alignment = WD_ALIGN_PARAGRAPH.CENTER
    logo_par.add_run().add_picture(str(logo), width=Inches(1.837))
    for _ in range(2):
        doc.add_paragraph()
    no_indent(
        p(
            doc,
            "MATA KULIAH VISUALISASI DATA\nDOSEN PENGAMPU: JOANG IPMAWATI, S.KOM., M.KOM.",
            style="Normal",
            align=WD_ALIGN_PARAGRAPH.CENTER,
            bold=True,
            size=12,
        )
    )
    for _ in range(2):
        doc.add_paragraph()
    no_indent(p(doc, "Disusun Oleh:", style="Normal", align=WD_ALIGN_PARAGRAPH.CENTER, bold=True, size=12))
    for author in [
        "Aisyah Nur Fadila 231111004",
        "Malihatus Saniyah 231111024",
        "Mohammad Fattachul 'Alim 231111025",
        "Nova Anugrahini 231111040",
    ]:
        no_indent(p(doc, author, style="Normal", align=WD_ALIGN_PARAGRAPH.CENTER, bold=True, size=12))
    for _ in range(3):
        doc.add_paragraph()
    for line in [
        "PROGRAM STUDI INFORMATIKA",
        "FAKULTAS TEKNOLOGI INFORMASI",
        "UNIVERSITAS NAHDLATUL ULAMA YOGYAKARTA",
        "2026",
    ]:
        no_indent(p(doc, line, style="Normal", align=WD_ALIGN_PARAGRAPH.CENTER, bold=True, size=12))

    doc.add_page_break()

    h(doc, "Ringkasan Eksekutif", 1)
    p(doc, "Proyek ini membahas ketimpangan distribusi dokter dan akses Puskesmas di Indonesia melalui dashboard interaktif. Analisis menghubungkan jumlah dokter dengan penduduk, jumlah Puskesmas, dan persentase Puskesmas tanpa dokter. Dengan cara ini, provinsi yang terlihat memiliki tenaga dokter cukup tetap diperiksa apakah dokter tersebut benar-benar hadir di layanan kesehatan primer. Data berasal dari BPS dan Kemenkes (Badan Pusat Statistik, 2024 dan Kementerian Kesehatan RI, 2025).")
    p(doc, f"Hasil pengolahan menunjukkan bahwa tahun 2024 memiliki {fmt_id(total_dokter)} dokter umum dan spesialis, {fmt_id(total_puskesmas)} Puskesmas, serta rasio nasional {fmt_id(rasio_nasional, 1)} dokter per 100.000 penduduk. Pada tahun yang sama, persentase Puskesmas tanpa dokter secara tertimbang mencapai {fmt_id(pct_2024, 2)}% atau sekitar {fmt_id(unit_tanpa_dokter, 0)} unit Puskesmas. Angka ini menunjukkan bahwa persoalan utama tidak berhenti pada jumlah dokter nasional, tetapi juga pada pemerataan dokter sampai tingkat fasilitas pelayanan kesehatan primer (Badan Pusat Statistik, 2024 dan Kementerian Kesehatan RI, 2025).")
    p(doc, f"Provinsi dengan rasio dokter terendah pada tahun 2024 adalah {low['provinsi']} dengan {fmt_id(low['rasio_dokter_100rb'], 1)} dokter per 100.000 penduduk, sedangkan rasio tertinggi terdapat di {high['provinsi']} dengan {fmt_id(high['rasio_dokter_100rb'], 1)} dokter per 100.000 penduduk. Jarak tertinggi dan terendah mencapai {fmt_id(disparity, 1)} kali, sehingga dashboard menempatkan disparitas antarprovinsi sebagai isu utama yang perlu dibaca secara visual (Badan Pusat Statistik, 2024 dan Kementerian Kesehatan RI, 2025).")
    p(doc, f"Kelompok prioritas penempatan terdiri atas {counts.get('Prioritas Penempatan', 0)} provinsi, yaitu {', '.join(with_rasio[with_rasio['kelompok'] == 'Prioritas Penempatan']['provinsi'].tolist())}. Provinsi tersebut berada di bawah median rasio dokter {fmt_id(med_2024, 1)} per 100.000 penduduk dan berada di atas acuan nasional Puskesmas tanpa dokter {fmt_id(pct_2024, 1)}%. Temuan ini menjadi dasar rekomendasi penambahan dan redistribusi dokter sesuai kondisi tiap wilayah (Kementerian Kesehatan RI, 2024a dan Kementerian Kesehatan RI, 2025).")

    h(doc, "Daftar Tabel", 1)
    for item in [
        "Tabel 1. Profil sumber dan cakupan data",
        "Tabel 2. Kamus variabel dan skala data",
        "Tabel 3. Ringkasan indikator nasional 2021 sampai 2024",
        "Tabel 4. Klasifikasi kuadran provinsi tahun 2024",
        "Tabel 5. Data mentah utama dashboard 2021 sampai 2024",
        "Tabel 6. Variabel dokter dan turunan dashboard tahun 2024",
    ]:
        no_indent(p(doc, item, style="Normal"))
    h(doc, "Daftar Gambar", 1)
    for item in [
        "Gambar 1. Sumber data persentase Puskesmas tanpa dokter tahun 2021",
        "Gambar 2. Sumber data persentase Puskesmas tanpa dokter tahun 2022",
        "Gambar 3. Sumber data persentase Puskesmas tanpa dokter tahun 2023",
        "Gambar 4. Sumber data persentase Puskesmas tanpa dokter tahun 2024",
        "Gambar 5. Sumber data jumlah Puskesmas tahun 2020 sampai 2024",
        "Gambar 6 sampai Gambar 9. Cuplikan PDF jumlah nakes di faskes menurut provinsi",
        "Gambar 10. Tampilan awal dashboard",
        "Gambar 11. Panel perbandingan rasio dokter antarprovinsi",
        "Gambar 12. Panel peta indikator utama",
        "Gambar 13. Panel kuadran rasio dokter dan Puskesmas tanpa dokter",
        "Gambar 14. Panel komposisi dokter umum dan dokter spesialis",
    ]:
        no_indent(p(doc, item, style="Normal"))
    h(doc, "Daftar Lampiran", 1)
    for item in [
        "Lampiran A. Data mentah utama dashboard",
        "Lampiran B. Variabel dokter dan turunan tahun 2024",
        "Lampiran C. Tautan dashboard dan repository lokal",
    ]:
        no_indent(p(doc, item, style="Normal"))

    doc.add_page_break()

    h(doc, "Pendahuluan & Problem Statement", 1)
    h(doc, "Latar Belakang", 2)
    p(doc, "Ketersediaan dokter merupakan salah satu faktor penting dalam mendukung akses masyarakat terhadap pelayanan kesehatan. Namun, jumlah dokter yang besar pada tingkat nasional atau provinsi belum tentu menunjukkan bahwa tenaga dokter telah tersebar secara merata. Sebuah provinsi dapat memiliki rasio dokter yang terlihat cukup, tetapi pada saat yang sama masih terdapat Puskesmas yang tidak memiliki dokter. Kondisi ini menunjukkan bahwa permasalahan tenaga kesehatan tidak hanya berkaitan dengan jumlah, tetapi juga dengan distribusi dan penempatannya pada fasilitas pelayanan kesehatan primer (Kementerian Kesehatan RI, 2024a dan Kementerian Kesehatan RI, 2025).")
    p(doc, "Puskesmas memiliki posisi penting karena peraturan terbaru mendefinisikannya sebagai fasilitas pelayanan kesehatan tingkat pertama yang menyelenggarakan dan mengoordinasikan pelayanan promotif, preventif, kuratif, rehabilitatif, dan paliatif di wilayah kerjanya. Karena Puskesmas bekerja langsung pada wilayah layanan masyarakat, keberadaan dokter di fasilitas ini menjadi bagian dari mutu akses dasar, bukan sekadar angka administratif pada tingkat provinsi (Kementerian Kesehatan RI, 2024a).")
    p(doc, f"Data proyek menunjukkan bahwa jumlah Puskesmas di Indonesia berada pada kisaran 10 ribu unit selama 2021 sampai 2024, yaitu 10.292 unit pada 2021, 10.374 unit pada 2022, 10.180 unit pada 2023, dan {fmt_id(total_puskesmas)} unit pada 2024. Pada periode yang sama, persentase tertimbang Puskesmas tanpa dokter bergerak dari 4,97% pada 2021, turun menjadi 3,27% pada 2023, lalu naik kembali menjadi {fmt_id(pct_2024, 2)}% pada 2024. Perubahan ini memperlihatkan bahwa ketersediaan dokter di Puskesmas masih perlu dipantau secara berkala (Kementerian Kesehatan RI, 2022, Kementerian Kesehatan RI, 2023, Kementerian Kesehatan RI, 2024b dan Kementerian Kesehatan RI, 2025).")
    p(doc, f"Pada tahun 2024, provinsi dengan persentase Puskesmas tanpa dokter tertinggi didominasi oleh wilayah Papua dan Maluku. Nilai tertinggi terdapat pada {top_pct.iloc[0]['provinsi']} sebesar {fmt_id(top_pct.iloc[0]['persen_puskesmas_tanpa_dokter'], 2)}%, kemudian {top_pct.iloc[1]['provinsi']} sebesar {fmt_id(top_pct.iloc[1]['persen_puskesmas_tanpa_dokter'], 2)}%, {top_pct.iloc[2]['provinsi']} sebesar {fmt_id(top_pct.iloc[2]['persen_puskesmas_tanpa_dokter'], 2)}%, dan {top_pct.iloc[3]['provinsi']} sebesar {fmt_id(top_pct.iloc[3]['persen_puskesmas_tanpa_dokter'], 2)}%. Pola tersebut menunjukkan bahwa analisis perlu memperlihatkan peta dan perbandingan antarprovinsi, bukan hanya angka nasional (Kementerian Kesehatan RI, 2025).")
    p(doc, f"Data tenaga medis yang disajikan dalam bentuk angka agregat sering kali belum cukup untuk menggambarkan kondisi akses pelayanan kesehatan secara menyeluruh. Pada 2024, rasio dokter tertinggi terdapat di {high['provinsi']} dengan {fmt_id(high['rasio_dokter_100rb'], 1)} dokter per 100.000 penduduk, sedangkan {low['provinsi']} hanya mencapai {fmt_id(low['rasio_dokter_100rb'], 1)} dokter per 100.000 penduduk. Selisih tersebut menunjukkan bahwa rata-rata nasional {fmt_id(rasio_nasional, 1)} dokter per 100.000 penduduk dapat menyembunyikan perbedaan yang cukup lebar antardaerah (Badan Pusat Statistik, 2024 dan Kementerian Kesehatan RI, 2025).")
    p(doc, "Melalui dashboard interaktif, data tersebut dapat disajikan menjadi informasi yang lebih mudah dipahami dan digunakan untuk mengidentifikasi wilayah yang membutuhkan penambahan maupun redistribusi dokter. Arah proyek ini sejalan dengan kebutuhan visualisasi data, yaitu mengubah data mentah menjadi narasi visual yang dapat membantu pembaca menemukan pola, membandingkan wilayah, dan melihat prioritas secara lebih cepat (Munzner, 2014 dan Ware, 2021).")

    h(doc, "Rumusan Masalah", 2)
    numbered(
        doc,
        [
            "Bagaimana disparitas rasio dokter antarprovinsi di Indonesia pada tahun 2024?",
            "Bagaimana perubahan jumlah Puskesmas dan persentase Puskesmas tanpa dokter pada tahun 2021 sampai 2024?",
            "Provinsi mana yang memiliki rasio dokter rendah dan persentase Puskesmas tanpa dokter tinggi?",
            "Bagaimana visualisasi data dapat membantu menentukan prioritas penambahan atau redistribusi dokter?",
        ],
    )

    h(doc, "Tujuan Proyek", 2)
    p(doc, "Proyek ini bertujuan untuk:")
    numbered(
        doc,
        [
            "Menganalisis disparitas rasio dokter antarprovinsi di Indonesia pada data tahun 2024.",
            "Menunjukkan perubahan jumlah Puskesmas dan persentase Puskesmas tanpa dokter selama periode 2021 sampai 2024.",
            "Mengidentifikasi provinsi yang memiliki rasio dokter relatif rendah dan masih memiliki Puskesmas tanpa dokter pada tahun 2024.",
            "Mengelompokkan provinsi berdasarkan kondisi jumlah dokter dan akses Puskesmas sebagai dasar penentuan prioritas.",
            "Menyajikan hasil analisis dalam dashboard interaktif yang mudah dipahami oleh pemerintah, akademisi, dan masyarakat.",
            "Memberikan rekomendasi awal berupa penambahan, pemerataan, atau redistribusi dokter sesuai kondisi setiap provinsi.",
        ],
    )
    p(doc, "Secara singkat, proyek ini bertujuan untuk menganalisis ketimpangan distribusi dokter antarprovinsi di Indonesia dan mengidentifikasi hubungan antara rasio dokter dengan ketersediaan dokter di Puskesmas. Hasil analisis disajikan melalui dashboard interaktif untuk membantu menentukan wilayah yang membutuhkan penambahan atau redistribusi tenaga dokter.")

    h(doc, "Batasan Masalah", 2)
    p(doc, "Analisis rasio dokter difokuskan pada 2024 karena data dokter dan rasio per 100.000 penduduk sudah lengkap. Data 2021 sampai 2023 digunakan untuk membaca tren jumlah Puskesmas dan Puskesmas tanpa dokter.")
    p(doc, "Empat daerah otonomi baru Papua memiliki data Puskesmas dan Puskesmas tanpa dokter pada 2023 dan 2024, tetapi belum memiliki data penduduk. Karena itu, rasio dokter belum dihitung untuk Papua Selatan, Papua Tengah, Papua Pegunungan, dan Papua Barat Daya.")

    h(doc, "Metodologi & Data Preparation", 1)
    h(doc, "Profil Dataset", 2)
    p(doc, "Data proyek disusun dari beberapa sumber karena indikator yang dianalisis berasal dari jenis data yang berbeda. Data penduduk digunakan sebagai dasar pembagi rasio dokter dan rasio Puskesmas. Data jumlah Puskesmas digunakan untuk membaca kapasitas fasilitas pelayanan primer. Data persentase Puskesmas tanpa dokter digunakan untuk melihat kekosongan dokter pada fasilitas layanan primer. Data jumlah dokter umum dan dokter spesialis digunakan untuk membentuk indikator rasio dokter dan komposisi profesi.")
    source_rows = [
        ["Penduduk provinsi", "BPS", "2021 sampai 2024", "Jiwa", "Penyebut rasio dokter dan rasio Puskesmas"],
        ["Jumlah Puskesmas", "Pusdatin Kemenkes", "2021 sampai 2024", "Unit", "Membaca ketersediaan fasilitas pelayanan primer"],
        ["Puskesmas tanpa dokter", "SISDMK Ditjen Nakes", "2021 sampai 2024", "Persen", "Membaca kekosongan dokter di Puskesmas"],
        ["Jumlah dokter", "Lampiran tenaga medis Kemenkes", "2024", "Orang", "Membentuk rasio dokter dan komposisi profesi"],
    ]
    add_table(doc, ["Komponen", "Sumber", "Tahun", "Satuan", "Kegunaan"], source_rows, widths=[1.15, 1.15, 1.0, 0.7, 1.85], font_size=8)
    caption(doc, "Tabel 1. Profil sumber dan cakupan data")
    source_note(doc, "Sumber: BPS, Pusdatin Kemenkes, SISDMK Ditjen Nakes, dan lampiran tenaga medis Kemenkes.")

    h(doc, "Bukti Data Mentah", 2)
    p(doc, "Screenshot sumber data diletakkan pada bab metodologi agar pembaca dapat langsung melihat bentuk data mentah sebelum data tersebut diproses menjadi dashboard. Tabel lengkap tetap diletakkan pada lampiran karena jumlah barisnya besar dan lebih tepat dibaca sebagai bahan pendukung.")
    raw_figures = [
        (DATA_DIR / "Persentase Puskesmas Tanpa Dokter Menurut Provinsi 2021.png", "Gambar 1. Sumber data persentase Puskesmas tanpa dokter menurut provinsi tahun 2021"),
        (DATA_DIR / "Persentase Puskesmas Tanpa Dokter Menurut Provinsi 2022.png", "Gambar 2. Sumber data persentase Puskesmas tanpa dokter menurut provinsi tahun 2022"),
        (DATA_DIR / "Persentase Puskesmas Tanpa Dokter Menurut Provinsi 2023.jpeg", "Gambar 3. Sumber data persentase Puskesmas tanpa dokter menurut provinsi tahun 2023"),
        (DATA_DIR / "Persentase Puskesmas Tanpa Dokter Menurut Provinsi 2024.jpeg", "Gambar 4. Sumber data persentase Puskesmas tanpa dokter menurut provinsi tahun 2024"),
        (DATA_DIR / "Jumlah Puskesmas PerProfinsi 2020 - 2024.jpeg", "Gambar 5. Sumber data jumlah Puskesmas per provinsi tahun 2020 sampai 2024"),
    ]
    for idx, (image_path, cap) in enumerate(raw_figures):
        if idx:
            doc.add_page_break()
        add_picture(doc, image_path, 5.7, cap)
        source_note(doc, "Sumber: berkas data mentah proyek dari SISDMK, Pusdatin Kemenkes, dan Sekretariat Ditjen Tenaga Kesehatan.")
    for idx, image_path in enumerate(pdf_pages, start=1):
        doc.add_page_break()
        add_picture(doc, image_path, 5.7, f"Gambar {5 + idx}. Cuplikan PDF jumlah nakes di faskes menurut provinsi halaman {idx}")
        source_note(doc, f"Sumber: {NAKES_PDF.name}.")

    doc.add_page_break()
    h(doc, "Kamus Variabel dan Skala Data", 2)
    dict_rows = []
    for row in pd.read_csv(DICTIONARY_CSV).itertuples():
        dict_rows.append([row.nama_kolom, row.deskripsi, row.tipe_data, row.skala, row.sumber, row.satuan])
    add_table(doc, ["Kolom", "Deskripsi", "Tipe", "Skala", "Sumber", "Satuan"], dict_rows, widths=[1.15, 1.75, 0.85, 0.65, 0.95, 0.55], font_size=7)
    caption(doc, "Tabel 2. Kamus variabel dan skala data")
    source_note(doc, "Sumber: data_dictionary.csv dari folder data proyek.")

    h(doc, "Tahapan Preprocessing Data", 2)
    p(doc, "Preprocessing dilakukan secara bertahap agar setiap kolom yang masuk ke dashboard memiliki format yang konsisten. Tahap pertama adalah mengumpulkan seluruh file sumber, yaitu data penduduk, jumlah Puskesmas, persentase Puskesmas tanpa dokter, dan jumlah dokter. Masing-masing file diperiksa terlebih dahulu berdasarkan satuan, periode tahun, dan nama provinsi agar tidak terjadi kesalahan ketika data digabungkan.")
    p(doc, "Tahap kedua adalah menyeragamkan nama provinsi. Beberapa sumber menggunakan penulisan yang berbeda, misalnya DI Yogyakarta, D.I. Yogyakarta, Kep. Bangka Belitung, atau Kepulauan Bangka Belitung. Nama provinsi disamakan dengan nama pada GeoJSON 38 provinsi agar data tabel dapat terhubung dengan peta pada dashboard.")
    p(doc, "Tahap ketiga adalah mengubah tipe data. Kolom penduduk, jumlah Puskesmas, jumlah dokter umum, jumlah dokter spesialis, dan jumlah dokter total diubah menjadi numerik. Kolom persentase Puskesmas tanpa dokter diubah menjadi angka desimal dengan satuan persen. Langkah ini diperlukan karena nilai yang masih berbentuk teks tidak dapat dipakai untuk menghitung rasio, median, Gini, atau klasifikasi kuadran.")
    p(doc, "Tahap keempat adalah memeriksa nilai kosong. Pada data tahun 2021 sampai 2023, jumlah dokter belum digunakan untuk menghitung rasio dokter karena kolom jumlah dokter pada dashboard belum terisi untuk periode tersebut. Pada 2023 dan 2024, empat provinsi baru di wilayah Papua juga belum memiliki data penduduk pada dataset dashboard. Nilai kosong tersebut tidak dipaksa menjadi nol karena angka nol akan menimbulkan makna yang salah pada perhitungan rasio.")
    p(doc, "Tahap kelima adalah menggabungkan data berdasarkan provinsi dan tahun. Setelah seluruh nama provinsi seragam dan tipe data sudah numerik, data penduduk, Puskesmas, persentase Puskesmas tanpa dokter, dan dokter digabungkan menjadi satu tabel utama. Hasil akhir preprocessing menghasilkan 144 baris data provinsi-tahun, terdiri atas 34 provinsi untuk 2021, 34 provinsi untuk 2022, 38 provinsi untuk 2023, dan 38 provinsi untuk 2024.")
    p(doc, "Tahap keenam adalah membentuk variabel turunan. Variabel turunan diperlukan karena angka mentah belum dapat langsung menjawab pertanyaan analisis. Jumlah dokter perlu dibandingkan dengan jumlah penduduk, jumlah Puskesmas perlu dibandingkan dengan jumlah penduduk, dan kondisi Puskesmas tanpa dokter perlu dibaca bersama rasio dokter agar prioritas penempatan dapat ditentukan.")
    p(doc, "Tahap terakhir adalah validasi akhir. Nilai agregat nasional dibandingkan kembali dengan angka sumber, nilai ekstrim diperiksa, dan provinsi yang tidak memiliki penduduk dipastikan tidak masuk dalam perhitungan rasio dokter per 100.000 penduduk. Dengan proses ini, dashboard menampilkan angka yang konsisten dengan data utama tanpa memaksakan nilai yang tidak tersedia.")

    h(doc, "Pembentukan Variabel Turunan", 2)
    p(doc, "Rumus berikut ditulis sebagai dasar pembentukan variabel turunan pada data dashboard. Rumus sengaja dipisahkan dari tabel agar pembaca dapat melihat proses hitungnya secara langsung.")
    equation(doc, "Jumlah dokter total = Jumlah dokter umum + Jumlah dokter spesialis")
    p(doc, "Rumus ini digunakan untuk menjumlahkan dokter umum dan dokter spesialis pada setiap provinsi. Hasilnya menjadi dasar perhitungan rasio dokter dan komposisi profesi.")
    equation(doc, "Rasio dokter per 100.000 penduduk = (Jumlah dokter total / Jumlah penduduk) × 100.000")
    p(doc, "Rasio dokter per 100.000 penduduk digunakan agar provinsi dengan jumlah penduduk berbeda tetap dapat dibandingkan secara setara.")
    equation(doc, "Rasio Puskesmas per 100.000 penduduk = (Jumlah Puskesmas / Jumlah penduduk) × 100.000")
    p(doc, "Rasio Puskesmas per 100.000 penduduk digunakan untuk membaca kerapatan fasilitas pelayanan primer terhadap jumlah penduduk.")
    equation(doc, "Dokter per Puskesmas = Jumlah dokter total / Jumlah Puskesmas")
    p(doc, "Dokter per Puskesmas digunakan untuk melihat rata-rata ketersediaan dokter jika jumlah dokter dibandingkan dengan jumlah fasilitas Puskesmas di provinsi yang sama.")
    equation(doc, "% Puskesmas tanpa dokter nasional = (Σ((p_i / 100) × Puskesmas_i) / ΣPuskesmas_i) × 100")
    p(doc, "Persentase nasional dihitung secara tertimbang karena setiap provinsi memiliki jumlah Puskesmas yang berbeda. Dengan pembobotan ini, provinsi dengan jumlah Puskesmas lebih besar memiliki pengaruh yang sesuai terhadap angka nasional.")
    equation(doc, "Indeks disparitas = Rasio dokter tertinggi / Rasio dokter terendah")
    p(doc, "Indeks disparitas digunakan untuk membaca jarak antara provinsi dengan rasio dokter tertinggi dan provinsi dengan rasio dokter terendah.")
    equation(doc, "Gini = Σ((2i - n - 1) × x_i) / (n × Σx_i)")
    p(doc, "Rumus Gini digunakan untuk mengukur ketimpangan rasio dokter antarprovinsi. Nilai yang mendekati nol menunjukkan distribusi semakin merata, sedangkan nilai yang semakin besar menunjukkan distribusi semakin timpang.")

    h(doc, "Ringkasan Data Setelah Preprocessing", 2)
    trend_rows = []
    for year, group in df.groupby("tahun"):
        pct = weighted_pct(group)
        trend_rows.append([
            str(year),
            fmt_id(int(group["jumlah_puskesmas"].sum())),
            fmt_id(pct, 2) + "%",
            fmt_id(group["jumlah_puskesmas"].sum() * pct / 100, 0),
            str(len(group)),
        ])
    add_table(doc, ["Tahun", "Jumlah Puskesmas", "% Puskesmas tanpa dokter", "Estimasi unit tanpa dokter", "Jumlah baris"], trend_rows, widths=[0.65, 1.15, 1.4, 1.4, 0.9], font_size=8)
    caption(doc, "Tabel 3. Ringkasan indikator nasional 2021 sampai 2024")
    source_note(doc, "Sumber: data.csv dashboard, dihitung ulang dari data BPS dan Kemenkes.")

    doc.add_page_break()
    h(doc, "Analisis dan Desain Visual", 1)
    h(doc, "Arsitektur Dashboard", 2)
    p(doc, "Dashboard disusun untuk membawa pembaca dari gambaran umum menuju analisis yang lebih rinci. Bagian awal menampilkan filter tahun, wilayah, dan provinsi, kemudian dilanjutkan dengan kartu indikator utama. Setelah itu, dashboard menyajikan bar chart rasio dokter, tren indikator, peta choropleth, scatter kuadran, stacked bar komposisi dokter, dan ringkasan insight.")
    p(doc, "Urutan ini dibuat agar pembaca tidak langsung masuk ke grafik yang kompleks. Pembaca terlebih dahulu mengetahui angka nasional, lalu melihat perbandingan provinsi, perubahan waktu, pola geografis, hubungan antarindikator, dan komposisi dokter umum serta spesialis.")
    add_picture(doc, ASSETS / "dashboard_overview.png", 5.7, "Gambar 10. Tampilan awal dashboard")
    source_note(doc, "Sumber: screenshot dashboard lokal proyek.")

    h(doc, "Rasionalisasi Pemilihan Visualisasi", 2)
    p(doc, f"Bar chart dipakai untuk membandingkan rasio dokter antarprovinsi karena grafik batang mudah digunakan untuk membaca peringkat. Pada panel ini, garis acuan nasional sebesar {fmt_id(rasio_nasional, 1)} dokter per 100.000 penduduk membantu pembaca membedakan provinsi yang berada di bawah dan di atas rata-rata tertimbang nasional (Badan Pusat Statistik, 2024 dan Kementerian Kesehatan RI, 2025).")
    add_picture(doc, ASSETS / "panel_a_rasio_dokter.png", 5.7, "Gambar 11. Panel perbandingan rasio dokter antarprovinsi")
    source_note(doc, "Sumber: screenshot dashboard lokal proyek.")
    p(doc, "Peta choropleth dipakai karena masalah Puskesmas tanpa dokter memiliki pola wilayah. Warna pada peta membantu pembaca melihat sebaran geografis secara cepat, terutama pada wilayah timur Indonesia yang memiliki nilai tinggi pada indikator Puskesmas tanpa dokter.")
    add_picture(doc, ASSETS / "panel_c_peta.png", 5.6, "Gambar 12. Panel peta indikator utama")
    source_note(doc, "Sumber: screenshot dashboard lokal proyek.")
    p(doc, f"Scatter kuadran dipakai untuk menghubungkan dua indikator, yaitu rasio dokter dan persentase Puskesmas tanpa dokter. Provinsi dengan rasio rendah dan persentase Puskesmas tanpa dokter tinggi ditempatkan sebagai prioritas penempatan. Berdasarkan data 2024, kelompok ini berisi {counts.get('Prioritas Penempatan', 0)} provinsi (Kementerian Kesehatan RI, 2025).")
    add_picture(doc, ASSETS / "panel_d_kuadran.png", 5.7, "Gambar 13. Panel kuadran rasio dokter dan Puskesmas tanpa dokter")
    source_note(doc, "Sumber: screenshot dashboard lokal proyek.")
    p(doc, "Stacked bar komposisi dokter dipakai karena dokter umum dan dokter spesialis tidak selalu tersebar dengan pola yang sama. Grafik ini membantu pembaca melihat apakah rasio dokter suatu provinsi lebih banyak dibentuk oleh dokter umum atau dokter spesialis.")
    add_picture(doc, ASSETS / "panel_e_komposisi.png", 5.7, "Gambar 14. Panel komposisi dokter umum dan dokter spesialis")
    source_note(doc, "Sumber: screenshot dashboard lokal proyek.")

    h(doc, "Penerapan Prinsip Gestalt", 2)
    p(doc, "Prinsip proximity diterapkan dengan meletakkan elemen yang saling berhubungan dalam jarak dekat. Filter tahun, wilayah, dan provinsi berada pada bagian atas karena menjadi pintu awal pembacaan dashboard. Kartu indikator ditempatkan berdekatan karena semua kartu berfungsi sebagai ringkasan nasional.")
    p(doc, "Prinsip similarity diterapkan melalui bentuk kartu yang konsisten dan warna yang memiliki makna sama pada beberapa panel. Warna teal digunakan untuk kondisi yang relatif baik, sedangkan warna merah muda digunakan untuk kondisi yang perlu perhatian. Konsistensi ini membantu pembaca mengenali makna visual tanpa membaca ulang legenda pada setiap panel.")
    p(doc, "Prinsip figure-ground diterapkan dengan latar putih, batas kartu tipis, dan grid chart yang tidak terlalu dominan. Pengaturan ini membuat batang, titik, warna peta, dan label utama lebih mudah menjadi fokus pembacaan. Prinsip visual tersebut mengikuti gagasan bahwa visualisasi yang baik perlu mengurangi beban baca dan membantu pembaca menemukan pola data secara langsung (Munzner, 2014 dan Ware, 2021).")

    h(doc, "Analisis Temuan", 2)
    p(doc, f"Rasio dokter nasional tahun 2024 sebesar {fmt_id(rasio_nasional, 1)} dokter per 100.000 penduduk belum menggambarkan pemerataan antarprovinsi. DKI Jakarta mencapai {fmt_id(high['rasio_dokter_100rb'], 1)} dokter per 100.000 penduduk, sedangkan Papua hanya {fmt_id(low['rasio_dokter_100rb'], 1)} dokter per 100.000 penduduk. Nilai Gini rasio dokter sebesar {fmt_id(gini_2024, 3)} memperkuat bahwa distribusi dokter masih belum merata (Badan Pusat Statistik, 2024 dan Kementerian Kesehatan RI, 2025).")
    p(doc, f"Provinsi prioritas penempatan terdiri atas {', '.join(with_rasio[with_rasio['kelompok'] == 'Prioritas Penempatan']['provinsi'].tolist())}. Provinsi tersebut memiliki rasio dokter di bawah median dan persentase Puskesmas tanpa dokter di atas angka nasional tertimbang. Artinya, provinsi ini menghadapi dua masalah sekaligus, yaitu jumlah dokter relatif rendah dan masih terdapat kekosongan dokter pada Puskesmas.")
    p(doc, f"Kelompok jumlah terbatas berisi {counts.get('Jumlah Terbatas', 0)} provinsi. Kelompok ini memiliki rasio dokter di bawah median, tetapi persentase Puskesmas tanpa dokter tidak lebih tinggi dari acuan nasional. Pada kelompok ini, masalah yang lebih menonjol adalah jumlah dokter terhadap penduduk, bukan kekosongan dokter pada Puskesmas.")

    doc.add_page_break()
    h(doc, "Klasifikasi Kuadran Tahun 2024", 2)
    quadrant_rows = []
    for label, criteria in [
        ("Relatif Baik", f"Rasio >= median {fmt_id(med_2024, 1)} dan % tanpa dokter <= {fmt_id(pct_2024, 1)}%"),
        ("Prioritas Penempatan", f"Rasio < median {fmt_id(med_2024, 1)} dan % tanpa dokter > {fmt_id(pct_2024, 1)}%"),
        ("Evaluasi Distribusi", f"Rasio >= median {fmt_id(med_2024, 1)} dan % tanpa dokter > {fmt_id(pct_2024, 1)}%"),
        ("Jumlah Terbatas", f"Rasio < median {fmt_id(med_2024, 1)} dan % tanpa dokter <= {fmt_id(pct_2024, 1)}%"),
    ]:
        provinces = with_rasio[with_rasio["kelompok"] == label]["provinsi"].tolist()
        quadrant_rows.append([label, criteria, str(len(provinces)), ", ".join(provinces) if provinces else "Tidak ada provinsi"])
    caption(doc, "Tabel 4. Klasifikasi kuadran provinsi tahun 2024")
    table_no_page_row_breaks(add_table(doc, ["Kelompok", "Kriteria", "Jumlah", "Provinsi"], quadrant_rows, widths=[1.15, 1.55, 0.5, 2.45], font_size=6.3))
    remove_last_empty_paragraph(doc)
    source_note(doc, "Sumber: data.csv dashboard, dihitung ulang dari data BPS dan Kemenkes.")

    doc.add_page_break()
    h(doc, "Rekomendasi Bisnis / Solusi", 1)
    p(doc, f"Rekomendasi pertama adalah memprioritaskan provinsi pada kelompok prioritas penempatan. Kelompok ini terdiri atas {', '.join(with_rasio[with_rasio['kelompok'] == 'Prioritas Penempatan']['provinsi'].tolist())}. Intervensi pada provinsi tersebut dapat diarahkan pada penambahan dokter, insentif penempatan, dan pemantauan Puskesmas yang belum memiliki dokter.")
    p(doc, "Rekomendasi kedua adalah memperlakukan daerah otonomi baru di wilayah Papua sebagai perhatian khusus dalam pembaruan data. Papua Selatan, Papua Tengah, Papua Pegunungan, dan Papua Barat Daya memiliki persentase Puskesmas tanpa dokter yang tinggi pada 2024, tetapi belum memiliki data penduduk pada dataset dashboard. Pembaruan data penduduk diperlukan agar rasio dokter per 100.000 penduduk dapat dihitung dengan benar.")
    p(doc, f"Rekomendasi ketiga adalah menggunakan dashboard sebagai alat monitoring tahunan. Pada 2024, estimasi Puskesmas tanpa dokter mencapai sekitar {fmt_id(unit_tanpa_dokter, 0)} unit. Angka ini dapat dijadikan titik awal evaluasi untuk melihat apakah kebijakan penempatan dokter pada tahun berikutnya berhasil menurunkan jumlah Puskesmas tanpa dokter.")
    p(doc, "Rekomendasi keempat adalah memisahkan pembacaan dokter umum dan dokter spesialis. Hal ini penting karena kebutuhan dokter umum berkaitan langsung dengan layanan primer, sedangkan dokter spesialis lebih banyak terkait layanan rujukan. Pemisahan indikator membantu rekomendasi menjadi lebih tepat sesuai jenis tenaga dokter yang dibutuhkan.")

    h(doc, "Tautan", 1)
    p(doc, "Dashboard lokal dapat diakses melalui http://127.0.0.1:5173/ selama server Vite berjalan pada komputer pengembang.")
    p(doc, r"Folder proyek lokal berada pada C:\Users\moftt\OneDrive\Documents\GitHub\visdat. Tautan publik perlu diganti setelah dashboard diunggah ke hosting yang dapat diakses dosen.")

    h(doc, "Kesimpulan", 1)
    p(doc, f"Proyek visualisasi data ini menunjukkan bahwa ketersediaan dokter perlu dibaca bersama kondisi Puskesmas. Pada tahun 2024 terdapat {fmt_id(total_dokter)} dokter dan {fmt_id(total_puskesmas)} Puskesmas dalam data dashboard, tetapi masih terdapat {fmt_id(pct_2024, 2)}% Puskesmas tanpa dokter secara tertimbang. Kondisi tersebut memperlihatkan bahwa jumlah dokter tidak otomatis menjamin pemerataan sampai fasilitas pelayanan kesehatan primer.")
    p(doc, f"Dashboard berhasil mengelompokkan provinsi menjadi {counts.get('Relatif Baik', 0)} provinsi relatif baik, {counts.get('Prioritas Penempatan', 0)} provinsi prioritas penempatan, {counts.get('Evaluasi Distribusi', 0)} provinsi evaluasi distribusi, dan {counts.get('Jumlah Terbatas', 0)} provinsi jumlah terbatas. Pengelompokan ini membantu pembaca memahami wilayah mana yang memerlukan penambahan dokter dan wilayah mana yang memerlukan penguatan distribusi.")
    p(doc, "Pengembangan berikutnya perlu menambahkan data dokter tahun 2021 sampai 2023, melengkapi data penduduk untuk daerah otonomi baru, dan menambahkan tingkat kabupaten atau kota. Dengan data yang lebih rinci, dashboard dapat memberikan rekomendasi yang lebih dekat dengan kebutuhan lapangan.")

    h(doc, "Daftar Pustaka", 1)
    refs = [
        "Badan Pusat Statistik (2024) Jumlah Penduduk Menurut Provinsi di Indonesia (Ribu Jiwa), 2024. Available at: https://sulut.bps.go.id/id/statistics-table/2/OTU4IzI%3D/jumlah-penduduk-menurut-provinsi-di-indonesia.html (Accessed: 21 July 2026).",
        "Kementerian Kesehatan RI (2022) Persentase Puskesmas Tanpa Dokter Menurut Provinsi Tahun 2021. Jakarta: Sekretariat Ditjen Tenaga Kesehatan.",
        "Kementerian Kesehatan RI (2023) Persentase Puskesmas Tanpa Dokter Menurut Provinsi Tahun 2022. Jakarta: Sekretariat Ditjen Tenaga Kesehatan.",
        "Kementerian Kesehatan RI (2024a) Peraturan Menteri Kesehatan Republik Indonesia Nomor 19 Tahun 2024 tentang Penyelenggaraan Pusat Kesehatan Masyarakat. Available at: https://renbut.kemkes.go.id/regulasi/Permenkes%20Nomor%2019%20Tahun%202024%20tentang%20Puskesmas.pdf (Accessed: 21 July 2026).",
        "Kementerian Kesehatan RI (2024b) Persentase Puskesmas Tanpa Dokter Menurut Provinsi Tahun 2023. Jakarta: Sekretariat Ditjen Tenaga Kesehatan.",
        "Kementerian Kesehatan RI (2025) Profil Kesehatan Indonesia 2024. Available at: https://kemkes.go.id/id/profil-kesehatan-indonesia-2024 (Accessed: 21 July 2026).",
        "Kementerian Kesehatan RI (2025) Persentase Puskesmas Tanpa Dokter Menurut Provinsi Tahun 2024. Jakarta: Sekretariat Ditjen Tenaga Kesehatan.",
        "Kementerian Kesehatan RI (2025) Jumlah Nakes di Faskes Menurut Provinsi 2021 sampai 2024. Jakarta: Kementerian Kesehatan RI.",
        "Munzner, T. (2014) Visualization Analysis and Design. Boca Raton: CRC Press.",
        "Pusat Data dan Informasi Kementerian Kesehatan RI (2024) Jumlah Puskesmas per Provinsi Tahun 2020 sampai 2024. Jakarta: Kementerian Kesehatan RI.",
        "Ware, C. (2021) Information Visualization: Perception for Design. 4th edn. Cambridge, MA: Morgan Kaufmann.",
    ]
    for ref in refs:
        ref_p = p(doc, ref, style="Normal")
        ref_p.paragraph_format.left_indent = Inches(0.3)
        ref_p.paragraph_format.first_line_indent = Inches(-0.3)

    new_section(doc, landscape=True)
    h(doc, "Lampiran A. Data Mentah Utama Dashboard", 1)
    raw_rows = []
    for row in df[["provinsi", "tahun", "penduduk", "jumlah_puskesmas", "persen_puskesmas_tanpa_dokter"]].itertuples(index=False):
        raw_rows.append([
            row.provinsi,
            str(row.tahun),
            fmt_id(row.penduduk, 0),
            fmt_id(row.jumlah_puskesmas, 0),
            fmt_id(row.persen_puskesmas_tanpa_dokter, 2) + "%",
        ])
    add_table(doc, ["Provinsi", "Tahun", "Penduduk", "Jumlah Puskesmas", "% Puskesmas tanpa dokter"], raw_rows, widths=[2.3, 0.7, 1.25, 1.25, 1.7], font_size=6.2)
    caption(doc, "Tabel 5. Data mentah utama dashboard 2021 sampai 2024")
    source_note(doc, "Sumber: data.csv dashboard, berasal dari BPS dan Kemenkes.")

    doc.add_page_break()
    h(doc, "Lampiran B. Variabel Dokter dan Turunan Tahun 2024", 1)
    derived_rows = []
    for row in y2024[["provinsi", "jumlah_dokter_umum", "jumlah_dokter_spesialis", "jumlah_dokter_total", "rasio_dokter_100rb", "rasio_puskesmas_100rb", "dokter_per_puskesmas"]].itertuples(index=False):
        derived_rows.append([
            row.provinsi,
            fmt_id(row.jumlah_dokter_umum, 0),
            fmt_id(row.jumlah_dokter_spesialis, 0),
            fmt_id(row.jumlah_dokter_total, 0),
            fmt_id(row.rasio_dokter_100rb, 2),
            fmt_id(row.rasio_puskesmas_100rb, 2),
            fmt_id(row.dokter_per_puskesmas, 2),
        ])
    add_table(doc, ["Provinsi", "Dokter umum", "Dokter spesialis", "Total dokter", "Rasio dokter", "Rasio Puskesmas", "Dokter/Puskesmas"], derived_rows, widths=[2.1, 1.05, 1.05, 1.05, 1.05, 1.05, 1.15], font_size=6.2)
    caption(doc, "Tabel 6. Variabel dokter dan turunan dashboard tahun 2024")
    source_note(doc, "Sumber: data.csv dashboard, dihitung ulang dari data BPS dan Kemenkes.")

    doc.add_page_break()
    h(doc, "Lampiran C. Tautan Dashboard dan Repository Lokal", 1)
    no_indent(p(doc, "Dashboard lokal: http://127.0.0.1:5173/.", style="Normal"))
    no_indent(p(doc, r"Folder proyek lokal: C:\Users\moftt\OneDrive\Documents\GitHub\visdat.", style="Normal"))
    no_indent(p(doc, "Catatan: tautan publik perlu diganti setelah dashboard diunggah ke hosting yang dapat diakses dosen.", style="Normal"))

    configure_footers(doc)
    doc.save(FINAL_DOCX)
    return FINAL_DOCX


if __name__ == "__main__":
    print(build_doc())
