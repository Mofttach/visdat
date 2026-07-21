from __future__ import annotations

import math
import zipfile
from pathlib import Path

import pandas as pd
import pypdfium2 as pdfium
from docx import Document
from docx.enum.section import WD_ORIENT, WD_SECTION
from docx.enum.table import WD_ALIGN_VERTICAL
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Inches, Pt, RGBColor


ROOT = Path(r"C:\Users\moftt\OneDrive\Documents\GitHub\visdat")
WORK = ROOT / "laporan_work"
ASSETS = WORK / "assets"
ASSETS.mkdir(parents=True, exist_ok=True)

TEMPLATE = Path(r"C:\Users\moftt\Downloads\Template FINAL PROJECT INFORMATIKA UNU YOGYAKARTA.docx")
DATA_DIR = Path(r"C:\Users\moftt\Downloads\Data Data Visdat")
DASHBOARD_CSV = DATA_DIR / "data.csv"
DICTIONARY_CSV = DATA_DIR / "data_dictionary.csv"
NAKES_PDF = DATA_DIR / "Jumlah Nakes di Fakses Menurut Provinsi 2021 - 2024.pdf"

FINAL_DOCX = ROOT / "Laporan_Final_Project_Visualisasi_Data_Nakes.docx"

FONT = "Arial"
ACCENT = RGBColor(0x00, 0x00, 0x00)
HEADER_FILL = "D9EAD3"
SUBTLE_FILL = "F2F2F2"


def fmt_id(value: float | int | None, decimals: int = 0) -> str:
    if value is None or (isinstance(value, float) and math.isnan(value)):
        return "NA"
    formatted = f"{value:,.{decimals}f}"
    return formatted.replace(",", "X").replace(".", ",").replace("X", ".")


def clear_doc(doc: Document) -> None:
    body = doc._body._element
    for child in list(body):
        if child.tag == qn("w:sectPr"):
            continue
        body.remove(child)


def set_run_font(run, size: float | None = None, bold: bool | None = None, italic: bool | None = None) -> None:
    run.font.name = FONT
    run._element.get_or_add_rPr().get_or_add_rFonts().set(qn("w:ascii"), FONT)
    run._element.get_or_add_rPr().get_or_add_rFonts().set(qn("w:hAnsi"), FONT)
    if size is not None:
        run.font.size = Pt(size)
    if bold is not None:
        run.bold = bold
    if italic is not None:
        run.italic = italic


def configure_styles(doc: Document) -> None:
    styles = doc.styles
    normal = styles["Normal"]
    normal.font.name = FONT
    normal._element.rPr.rFonts.set(qn("w:ascii"), FONT)
    normal._element.rPr.rFonts.set(qn("w:hAnsi"), FONT)
    normal.font.size = Pt(12)

    for name in ["Paragraph", "Heading 1", "Heading 2", "Heading 3", "Heading 5", "List Paragraph"]:
        if name not in [s.name for s in styles]:
            continue
        style = styles[name]
        style.font.name = FONT
        style._element.get_or_add_rPr().get_or_add_rFonts().set(qn("w:ascii"), FONT)
        style._element.get_or_add_rPr().get_or_add_rFonts().set(qn("w:hAnsi"), FONT)
        style.font.size = Pt(12)

    if "Paragraph" in [s.name for s in styles]:
        paragraph_style = styles["Paragraph"]
        paragraph_style.paragraph_format.first_line_indent = Inches(0.5)
        paragraph_style.paragraph_format.line_spacing = 1.5
        paragraph_style.paragraph_format.space_after = Pt(6)
        paragraph_style.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY

    h1 = styles["Heading 1"]
    h1.font.bold = True
    h1.font.size = Pt(12)
    h1.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    h1.paragraph_format.space_before = Pt(0)
    h1.paragraph_format.space_after = Pt(12)
    h1.paragraph_format.keep_with_next = True

    h2 = styles["Heading 2"]
    h2.font.bold = True
    h2.font.size = Pt(12)
    h2.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT
    h2.paragraph_format.space_before = Pt(12)
    h2.paragraph_format.space_after = Pt(6)
    h2.paragraph_format.keep_with_next = True

    h3 = styles["Heading 3"]
    h3.font.bold = True
    h3.font.size = Pt(12)
    h3.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT
    h3.paragraph_format.space_before = Pt(6)
    h3.paragraph_format.space_after = Pt(4)
    h3.paragraph_format.keep_with_next = True


def configure_section(section, landscape: bool = False) -> None:
    section.orientation = WD_ORIENT.LANDSCAPE if landscape else WD_ORIENT.PORTRAIT
    if landscape:
        section.page_width = Cm(29.7)
        section.page_height = Cm(21.0)
    else:
        section.page_width = Cm(21.0)
        section.page_height = Cm(29.7)
    section.left_margin = Cm(4.0)
    section.right_margin = Cm(3.0)
    section.top_margin = Cm(3.0)
    section.bottom_margin = Cm(3.0)
    section.header_distance = Cm(1.25)
    section.footer_distance = Cm(1.25)


def extract_logo() -> Path:
    logo = ASSETS / "template_logo_unu.png"
    if logo.exists():
        return logo
    with zipfile.ZipFile(TEMPLATE) as zf:
        logo.write_bytes(zf.read("word/media/image1.png"))
    return logo


def render_pdf_pages() -> list[Path]:
    out_paths: list[Path] = []
    pdf = pdfium.PdfDocument(str(NAKES_PDF))
    for i in range(len(pdf)):
        out = ASSETS / f"jumlah_nakes_pdf_page_{i + 1}.png"
        page = pdf[i]
        bitmap = page.render(scale=2.0)
        bitmap.to_pil().save(out)
        out_paths.append(out)
    return out_paths


def paragraph(doc: Document, text: str = "", style: str | None = "Paragraph", align=None, bold=False, size=None):
    p = doc.add_paragraph(style=style)
    if align is not None:
        p.alignment = align
    run = p.add_run(text)
    set_run_font(run, size=size, bold=bold)
    return p


def heading(doc: Document, text: str, level: int = 1):
    p = doc.add_paragraph(style=f"Heading {level}")
    p.add_run(text.upper() if level == 1 else text)
    for run in p.runs:
        set_run_font(run, size=12, bold=True)
    return p


def caption(doc: Document, text: str):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(3)
    p.paragraph_format.space_after = Pt(9)
    run = p.add_run(text)
    set_run_font(run, size=10, italic=True)
    return p


def source_note(doc: Document, text: str):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(6)
    run = p.add_run(text)
    set_run_font(run, size=9, italic=True)
    return p


def add_picture(doc: Document, image_path: Path, width_in: float, caption_text: str | None = None):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run()
    r.add_picture(str(image_path), width=Inches(width_in))
    if caption_text:
        caption(doc, caption_text)


def set_cell(cell, text: str, bold: bool = False, fill: str | None = None, size: float = 9, align=None):
    cell.text = "" if text is None else str(text)
    cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    for p in cell.paragraphs:
        if align is not None:
            p.alignment = align
        p.paragraph_format.space_after = Pt(0)
        for run in p.runs:
            set_run_font(run, size=size, bold=bold)
    if fill:
        tc_pr = cell._tc.get_or_add_tcPr()
        shd = OxmlElement("w:shd")
        shd.set(qn("w:fill"), fill)
        tc_pr.append(shd)


def set_repeat_header(row):
    tr_pr = row._tr.get_or_add_trPr()
    tbl_header = OxmlElement("w:tblHeader")
    tbl_header.set(qn("w:val"), "true")
    tr_pr.append(tbl_header)


def add_table(doc: Document, headers: list[str], rows: list[list[str]], widths: list[float] | None = None, font_size: float = 9):
    table = doc.add_table(rows=1, cols=len(headers))
    table.style = "Table Grid"
    table.autofit = False
    set_repeat_header(table.rows[0])
    for idx, header in enumerate(headers):
        set_cell(table.rows[0].cells[idx], header, bold=True, fill=HEADER_FILL, size=font_size, align=WD_ALIGN_PARAGRAPH.CENTER)
        if widths:
            table.rows[0].cells[idx].width = Inches(widths[idx])
    for row in rows:
        cells = table.add_row().cells
        for idx, value in enumerate(row):
            align = WD_ALIGN_PARAGRAPH.CENTER if idx > 0 and len(str(value)) < 24 else WD_ALIGN_PARAGRAPH.LEFT
            set_cell(cells[idx], value, size=font_size, align=align)
            if widths:
                cells[idx].width = Inches(widths[idx])
    doc.add_paragraph()
    return table


def add_page_number(paragraph):
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = paragraph.add_run()
    set_run_font(run, size=10)
    fld_begin = OxmlElement("w:fldChar")
    fld_begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = "PAGE"
    fld_sep = OxmlElement("w:fldChar")
    fld_sep.set(qn("w:fldCharType"), "separate")
    text = OxmlElement("w:t")
    text.text = "1"
    fld_end = OxmlElement("w:fldChar")
    fld_end.set(qn("w:fldCharType"), "end")
    run._r.append(fld_begin)
    run._r.append(instr)
    run._r.append(fld_sep)
    run._r.append(text)
    run._r.append(fld_end)


def configure_footers(doc: Document):
    for idx, section in enumerate(doc.sections):
        section.footer.is_linked_to_previous = False
        if idx == 0:
            section.different_first_page_header_footer = True
        footer = section.footer
        for p in footer.paragraphs:
            p.clear()
        if not footer.paragraphs:
            p = footer.add_paragraph()
        else:
            p = footer.paragraphs[0]
        add_page_number(p)


def section_break(doc: Document, landscape: bool = False):
    new_section = doc.add_section(WD_SECTION.NEW_PAGE)
    configure_section(new_section, landscape=landscape)
    return new_section


def prepare_data():
    df = pd.read_csv(DASHBOARD_CSV)
    dictionary = pd.read_csv(DICTIONARY_CSV)
    for col in ["penduduk", "jumlah_dokter_umum", "jumlah_dokter_spesialis", "jumlah_dokter_total", "rasio_dokter_100rb", "rasio_puskesmas_100rb", "dokter_per_puskesmas"]:
        df[col] = pd.to_numeric(df[col], errors="coerce")
    return df, dictionary


def weighted_pct(group: pd.DataFrame) -> float:
    return ((group["persen_puskesmas_tanpa_dokter"] / 100) * group["jumlah_puskesmas"]).sum() / group["jumlah_puskesmas"].sum() * 100


def gini(values: pd.Series) -> float:
    vals = sorted([float(v) for v in values if pd.notna(v)])
    n = len(vals)
    if n < 2:
        return 0.0
    total = sum(vals)
    return sum((2 * (i + 1) - n - 1) * value for i, value in enumerate(vals)) / (n * total) if total else 0.0


def median(values: pd.Series) -> float:
    vals = sorted([float(v) for v in values if pd.notna(v)])
    n = len(vals)
    if not vals:
        return 0.0
    return vals[n // 2] if n % 2 else (vals[n // 2 - 1] + vals[n // 2]) / 2


def classify(row, med, national_pct):
    high = row["rasio_dokter_100rb"] >= med
    good = row["persen_puskesmas_tanpa_dokter"] <= national_pct
    if high and good:
        return "Relatif Baik"
    if (not high) and (not good):
        return "Prioritas Penempatan"
    if high and (not good):
        return "Evaluasi Distribusi"
    return "Jumlah Terbatas"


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
    total_puskesmas_2024 = int(y2024["jumlah_puskesmas"].sum())
    total_pop_2024 = float(y2024["penduduk"].dropna().sum())
    rasio_nasional = total_dokter / total_pop_2024 * 100000
    pct_2024 = weighted_pct(y2024)
    unit_tanpa_dokter_2024 = total_puskesmas_2024 * pct_2024 / 100
    med_2024 = median(y2024["rasio_dokter_100rb"])
    gini_2024 = gini(y2024["rasio_dokter_100rb"])
    disparity = y2024["rasio_dokter_100rb"].max() / y2024["rasio_dokter_100rb"].min()
    with_rasio = y2024.dropna(subset=["rasio_dokter_100rb"]).copy()
    with_rasio["kelompok"] = with_rasio.apply(lambda row: classify(row, med_2024, pct_2024), axis=1)
    counts = with_rasio["kelompok"].value_counts().to_dict()
    low = with_rasio.sort_values("rasio_dokter_100rb").iloc[0]
    high = with_rasio.sort_values("rasio_dokter_100rb", ascending=False).iloc[0]
    top_pct = y2024.sort_values("persen_puskesmas_tanpa_dokter", ascending=False).head(6)
    trend_rows = []
    for year, group in df.groupby("tahun"):
        trend_rows.append([
            str(year),
            fmt_id(int(group["jumlah_puskesmas"].sum())),
            fmt_id(weighted_pct(group), 2) + "%",
            fmt_id(group["jumlah_puskesmas"].sum() * weighted_pct(group) / 100, 0),
            str(len(group)),
        ])

    # Cover
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(0)
    r = p.add_run("LAPORAN FINAL PROJECT\nVISUALISASI DISPARITAS DOKTER DAN AKSES PUSKESMAS DI INDONESIA TAHUN 2021-2024")
    set_run_font(r, size=14, bold=True)

    for _ in range(2):
        doc.add_paragraph()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.add_run().add_picture(str(logo), width=Inches(1.837))

    for _ in range(2):
        doc.add_paragraph()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run("MATA KULIAH VISUALISASI DATA\nDOSEN PENGAMPU: JOANG IPMAWATI, S.KOM., M.KOM.")
    set_run_font(r, size=12, bold=True)

    for _ in range(2):
        doc.add_paragraph()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run("Disusun Oleh:")
    set_run_font(r, size=12, bold=True)
    authors = [
        "Aisyah Nur Fadila 231111004",
        "Malihatus Saniyah 231111024",
        "Mohammad Fattachul 'Alim 231111025",
        "Nova Anugrahini 231111040",
    ]
    for author in authors:
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p.add_run(author)
        set_run_font(r, size=12, bold=True)

    for _ in range(3):
        doc.add_paragraph()
    for line in [
        "PROGRAM STUDI INFORMATIKA",
        "FAKULTAS TEKNOLOGI INFORMASI",
        "UNIVERSITAS NAHDLATUL ULAMA YOGYAKARTA",
        "2026",
    ]:
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p.add_run(line)
        set_run_font(r, size=12, bold=True)

    doc.add_page_break()

    # Executive summary and front matter
    heading(doc, "Ringkasan Eksekutif", 1)
    paragraph(doc, f"Dashboard ini menganalisis 144 baris data provinsi-tahun tentang penduduk, jumlah Puskesmas, persentase Puskesmas tanpa dokter, jumlah dokter umum, jumlah dokter spesialis, dan variabel turunan pada periode 2021 sampai 2024 (Tim Penyusun, 2026).")
    paragraph(doc, f"Pada tahun 2024 dataset dashboard mencatat {fmt_id(total_dokter)} dokter umum dan spesialis, {fmt_id(total_puskesmas_2024)} Puskesmas, rasio nasional {fmt_id(rasio_nasional, 1)} dokter per 100.000 penduduk, serta {fmt_id(pct_2024, 2)}% Puskesmas tanpa dokter atau sekitar {fmt_id(unit_tanpa_dokter_2024, 0)} unit layanan primer (Tim Penyusun, 2026).")
    paragraph(doc, f"Provinsi dengan rasio dokter terendah pada tahun 2024 adalah {low['provinsi']} dengan {fmt_id(low['rasio_dokter_100rb'], 1)} dokter per 100.000 penduduk, sedangkan rasio tertinggi adalah {high['provinsi']} dengan {fmt_id(high['rasio_dokter_100rb'], 1)} dokter per 100.000 penduduk (Tim Penyusun, 2026).")
    paragraph(doc, f"Kelompok prioritas penempatan berisi {counts.get('Prioritas Penempatan', 0)} provinsi, yaitu {', '.join(with_rasio[with_rasio['kelompok'] == 'Prioritas Penempatan']['provinsi'].tolist())}, karena rasio dokter berada di bawah median {fmt_id(med_2024, 1)} dan persentase Puskesmas tanpa dokter berada di atas acuan nasional {fmt_id(pct_2024, 1)}% (Tim Penyusun, 2026).")
    paragraph(doc, "Rekomendasi utama laporan ini adalah memprioritaskan intervensi SDM kesehatan di provinsi prioritas penempatan, memisahkan analisis dokter umum dan spesialis, serta memakai dashboard sebagai alat monitoring tahunan berbasis provinsi (Tim Penyusun, 2026).")

    doc.add_page_break()
    heading(doc, "Daftar Tabel", 1)
    for item in [
        "Tabel 1. Profil sumber dan cakupan data",
        "Tabel 2. Kamus variabel dan skala data",
        "Tabel 3. Rumus pembentukan variabel turunan",
        "Tabel 4. Ringkasan indikator nasional 2021-2024",
        "Tabel 5. Klasifikasi kuadran provinsi tahun 2024",
        "Tabel 6. Data mentah utama dashboard 2021-2024",
        "Tabel 7. Variabel dokter dan turunan dashboard tahun 2024",
        "Tabel 8. Kamus data lampiran",
    ]:
        paragraph(doc, item, style="Normal")
    heading(doc, "Daftar Gambar", 1)
    for item in [
        "Gambar 1. Tampilan awal dashboard",
        "Gambar 2. Panel perbandingan rasio dokter antarprovinsi",
        "Gambar 3. Panel peta choropleth indikator utama",
        "Gambar 4. Panel kuadran rasio dokter dan Puskesmas tanpa dokter",
        "Gambar 5. Panel komposisi dokter umum dan dokter spesialis",
        "Gambar 6 sampai Gambar 14. Lampiran gambar sumber data mentah",
    ]:
        paragraph(doc, item, style="Normal")
    heading(doc, "Daftar Lampiran", 1)
    for item in [
        "Lampiran A. Data mentah utama dashboard",
        "Lampiran B. Variabel dokter dan turunan 2024",
        "Lampiran C. Kamus data",
        "Lampiran D. Gambar sumber data mentah",
        "Lampiran E. Tautan dashboard dan repository lokal",
    ]:
        paragraph(doc, item, style="Normal")
    doc.add_page_break()

    # 1
    heading(doc, "1. Pendahuluan & Problem Statement", 1)
    heading(doc, "1.1 Latar Belakang Masalah", 2)
    paragraph(doc, "Puskesmas didefinisikan sebagai fasilitas pelayanan kesehatan tingkat pertama yang menyelenggarakan dan mengoordinasikan pelayanan promotif, preventif, kuratif, rehabilitatif, dan paliatif di wilayah kerjanya menurut Peraturan Menteri Kesehatan Republik Indonesia Nomor 19 Tahun 2024 (Kementerian Kesehatan RI, 2024a).")
    paragraph(doc, f"Dataset dashboard mencatat jumlah Puskesmas nasional sebesar 10.292 unit pada 2021, 10.374 unit pada 2022, 10.180 unit pada 2023, dan {fmt_id(total_puskesmas_2024)} unit pada 2024 (Tim Penyusun, 2026).")
    paragraph(doc, f"Persentase tertimbang Puskesmas tanpa dokter dalam dataset dashboard turun dari 4,97% pada 2021 menjadi 3,27% pada 2023, tetapi naik kembali menjadi {fmt_id(pct_2024, 2)}% pada 2024 (Tim Penyusun, 2026).")
    paragraph(doc, f"Pada 2024, enam persentase Puskesmas tanpa dokter tertinggi berada di {', '.join([f'{row.provinsi} {fmt_id(row.persen_puskesmas_tanpa_dokter, 2)}%' for row in top_pct.itertuples()])}, sehingga persoalan akses dokter paling kuat terbaca di kawasan timur Indonesia (Tim Penyusun, 2026).")
    paragraph(doc, f"Rasio dokter 2024 menunjukkan ketimpangan sebesar {fmt_id(disparity, 1)} kali antara DKI Jakarta sebagai rasio tertinggi {fmt_id(high['rasio_dokter_100rb'], 1)} dan Papua sebagai rasio terendah {fmt_id(low['rasio_dokter_100rb'], 1)} dokter per 100.000 penduduk (Tim Penyusun, 2026).")
    paragraph(doc, f"Nilai Gini rasio dokter 2024 sebesar {fmt_id(gini_2024, 3)} menunjukkan distribusi dokter antarprovinsi belum merata meskipun total dokter nasional dalam dataset mencapai {fmt_id(total_dokter)} orang (Tim Penyusun, 2026).")

    heading(doc, "1.2 Rumusan Masalah", 2)
    for item in [
        "Bagaimana perbandingan rasio dokter per 100.000 penduduk antarprovinsi pada tahun 2024?",
        "Provinsi mana yang memiliki risiko akses layanan primer karena rasio dokter rendah dan persentase Puskesmas tanpa dokter tinggi?",
        "Bagaimana perubahan jumlah Puskesmas dan persentase Puskesmas tanpa dokter pada periode 2021 sampai 2024?",
        "Bagaimana dashboard visual dapat membantu pembaca menemukan provinsi prioritas secara cepat dan berbasis data?",
    ]:
        paragraph(doc, item, style="List Paragraph")

    heading(doc, "1.3 Tujuan", 2)
    paragraph(doc, f"Tujuan laporan ini adalah menyajikan visualisasi yang membandingkan {fmt_id(total_dokter)} dokter, {fmt_id(total_puskesmas_2024)} Puskesmas, dan {fmt_id(pct_2024, 2)}% Puskesmas tanpa dokter pada dataset dashboard tahun 2024 (Tim Penyusun, 2026).")
    paragraph(doc, f"Tujuan analitis laporan ini adalah mengelompokkan 34 provinsi yang memiliki rasio dokter terisi ke dalam empat kuadran berdasarkan median rasio {fmt_id(med_2024, 1)} dan acuan Puskesmas tanpa dokter {fmt_id(pct_2024, 1)}% (Tim Penyusun, 2026).")

    heading(doc, "1.4 Batasan Masalah", 2)
    paragraph(doc, "Analisis mengikuti dataset dashboard sebagai sumber angka utama karena pengguna menetapkan prioritas data pada dataset dashboard dibanding gambar atau PDF mentah (Tim Penyusun, 2026).")
    paragraph(doc, "Rasio dokter antarprovinsi hanya dianalisis untuk tahun 2024 karena kolom jumlah dokter dan rasio dokter pada file data.csv dashboard terisi pada 2024, sedangkan tahun 2021 sampai 2023 hanya dipakai untuk tren jumlah Puskesmas dan persentase Puskesmas tanpa dokter (Tim Penyusun, 2026).")
    paragraph(doc, "Empat daerah otonomi baru Papua pada 2023 dan 2024 memiliki nilai jumlah Puskesmas dan persentase Puskesmas tanpa dokter, tetapi tidak memiliki nilai penduduk pada dataset dashboard sehingga rasio per 100.000 penduduk tidak dihitung untuk daerah tersebut (Tim Penyusun, 2026).")

    # 2
    doc.add_page_break()
    heading(doc, "2. Metodologi & Data Preparation", 1)
    heading(doc, "2.1 Profil Dataset", 2)
    source_rows = [
        ["Penduduk provinsi", "BPS", "2021-2024", "Jiwa", "Dipakai sebagai penyebut rasio per 100.000 penduduk"],
        ["Jumlah Puskesmas", "Pusdatin Kemenkes", "2021-2024", "Unit", "Dipakai untuk indikator akses layanan primer"],
        ["Puskesmas tanpa dokter", "SISDMK Ditjen Nakes", "2021-2024", "Persen", "Dipakai sebagai indikator kekosongan dokter di Puskesmas"],
        ["Jumlah dokter", "Lampiran Tenaga Medis Kemenkes", "2024 pada dashboard", "Orang", "Dipakai untuk rasio dokter dan komposisi profesi"],
    ]
    add_table(doc, ["Komponen", "Sumber", "Tahun", "Satuan", "Peran Analisis"], source_rows, widths=[1.25, 1.25, 1.0, 0.8, 1.8], font_size=8.5)
    caption(doc, "Tabel 1. Profil sumber dan cakupan data")
    source_note(doc, "Sumber: data_dictionary.csv dan data.csv dashboard, diolah penulis (Tim Penyusun, 2026).")

    dict_rows = []
    for row in dictionary.itertuples():
        dict_rows.append([row.nama_kolom, row.deskripsi, row.tipe_data, row.skala, row.sumber, row.satuan])
    add_table(doc, ["Kolom", "Deskripsi", "Tipe", "Skala", "Sumber", "Satuan"], dict_rows, widths=[1.35, 2.1, 1.0, 0.8, 1.0, 0.7], font_size=7.7)
    caption(doc, "Tabel 2. Kamus variabel dan skala data")
    source_note(doc, "Sumber: data_dictionary.csv dashboard, diolah penulis (Tim Penyusun, 2026).")

    heading(doc, "2.2 Tahapan Data Preparation", 2)
    for item in [
        "Menggabungkan data penduduk, jumlah Puskesmas, persentase Puskesmas tanpa dokter, dan jumlah tenaga medis berdasarkan pasangan provinsi dan tahun.",
        "Menyeragamkan nama provinsi agar cocok dengan GeoJSON 38 provinsi Indonesia yang dipakai pada peta choropleth.",
        "Mengubah kolom numerik menjadi tipe angka, menghapus pemisah ribuan, dan memakai titik desimal sesuai format CSV dashboard.",
        "Menandai nilai kosong sebagai NA agar rasio dokter tidak dihitung untuk provinsi atau tahun yang tidak memiliki penduduk atau jumlah dokter.",
        "Membentuk variabel turunan yang dipakai dashboard, yaitu rasio dokter, rasio Puskesmas, dokter per Puskesmas, Gini, indeks disparitas, dan kuadran prioritas.",
    ]:
        paragraph(doc, item, style="List Paragraph")

    heading(doc, "2.3 Rumus Pembentukan Variabel Turunan", 2)
    formula_rows = [
        ["Jumlah dokter total", "jumlah_dokter_umum + jumlah_dokter_spesialis", "Orang", "Mengukur total dokter medis"],
        ["Rasio dokter per 100.000 penduduk", "(jumlah_dokter_total / penduduk) x 100.000", "Per 100.000 penduduk", "Membandingkan provinsi dengan populasi berbeda"],
        ["Rasio Puskesmas per 100.000 penduduk", "(jumlah_puskesmas / penduduk) x 100.000", "Per 100.000 penduduk", "Membaca kerapatan layanan primer"],
        ["Dokter per Puskesmas", "jumlah_dokter_total / jumlah_puskesmas", "Orang per unit", "Membaca rata-rata beban dokter per fasilitas"],
        ["Persentase Puskesmas tanpa dokter tertimbang", "sum((persen_tanpa_dokter / 100) x jumlah_puskesmas) / sum(jumlah_puskesmas) x 100", "Persen", "Membentuk angka nasional tertimbang"],
        ["Median rasio dokter", "nilai tengah rasio_dokter_100rb setelah diurutkan", "Per 100.000 penduduk", "Ambang sumbu X kuadran"],
        ["Gini rasio dokter", "sum((2i - n - 1) x x_i) / (n x sum(x_i)) untuk x_i terurut naik", "0 sampai 1", "Mengukur ketimpangan distribusi"],
        ["Indeks disparitas", "max(rasio_dokter_100rb) / min(rasio_dokter_100rb)", "Kali", "Membaca jarak rasio tertinggi dan terendah"],
        ["Kuadran prioritas", "rasio dibanding median dan persen tanpa dokter dibanding acuan nasional", "Kategori", "Mengelompokkan provinsi untuk rekomendasi"],
    ]
    add_table(doc, ["Variabel", "Rumus", "Satuan", "Kegunaan"], formula_rows, widths=[1.4, 2.5, 1.0, 1.45], font_size=8)
    caption(doc, "Tabel 3. Rumus pembentukan variabel turunan")
    source_note(doc, "Sumber: src/lib/metrics.ts dan data_dictionary.csv dashboard, diolah penulis (Tim Penyusun, 2026).")

    heading(doc, "2.4 Ringkasan Indikator Nasional", 2)
    add_table(doc, ["Tahun", "Jumlah Puskesmas", "% Puskesmas tanpa dokter", "Estimasi unit tanpa dokter", "Jumlah provinsi/baris"], trend_rows, widths=[0.75, 1.2, 1.55, 1.55, 1.2], font_size=9)
    caption(doc, "Tabel 4. Ringkasan indikator nasional 2021-2024")
    source_note(doc, "Sumber: data.csv dashboard, diolah penulis dengan pembobot jumlah Puskesmas (Tim Penyusun, 2026).")

    # 3 visuals
    doc.add_page_break()
    heading(doc, "3. Analisis dan Desain Visual", 1)
    heading(doc, "3.1 Arsitektur Dashboard", 2)
    paragraph(doc, "Dashboard memakai alur data CSV, proses parsing numerik, filter tahun/wilayah/provinsi, perhitungan agregat nasional, dan lima panel visual untuk menjawab perbandingan, tren, peta, hubungan indikator, serta komposisi profesi (Tim Penyusun, 2026).")
    paragraph(doc, "Arsitektur visual dashboard terdiri atas KPI nasional, bar chart rasio dokter, line chart perubahan indikator, peta choropleth, scatter kuadran, stacked bar komposisi profesi, dan ringkasan insight tekstual (Tim Penyusun, 2026).")

    section_break(doc, landscape=True)
    add_picture(doc, ASSETS / "dashboard_overview.png", 8.6, "Gambar 1. Tampilan awal dashboard")
    source_note(doc, "Sumber: screenshot dashboard lokal http://127.0.0.1:5173/ pada 21 Juli 2026.")
    doc.add_page_break()
    add_picture(doc, ASSETS / "panel_a_rasio_dokter.png", 8.6, "Gambar 2. Panel perbandingan rasio dokter antarprovinsi")
    source_note(doc, "Sumber: screenshot dashboard lokal, data.csv dashboard tahun 2024.")
    doc.add_page_break()
    add_picture(doc, ASSETS / "panel_c_peta.png", 8.2, "Gambar 3. Panel peta choropleth indikator utama")
    source_note(doc, "Sumber: screenshot dashboard lokal, data.csv dashboard tahun 2024 dan GeoJSON 38 provinsi.")
    doc.add_page_break()
    add_picture(doc, ASSETS / "panel_d_kuadran.png", 8.6, "Gambar 4. Panel kuadran rasio dokter dan Puskesmas tanpa dokter")
    source_note(doc, "Sumber: screenshot dashboard lokal, data.csv dashboard tahun 2024.")
    doc.add_page_break()
    add_picture(doc, ASSETS / "panel_e_komposisi.png", 8.6, "Gambar 5. Panel komposisi dokter umum dan dokter spesialis")
    source_note(doc, "Sumber: screenshot dashboard lokal, data.csv dashboard tahun 2024.")

    section_break(doc, landscape=False)
    heading(doc, "3.2 Rasionalisasi Pemilihan Visualisasi", 2)
    paragraph(doc, f"Bar chart dipakai untuk mengurutkan 34 provinsi yang memiliki rasio dokter 2024, sehingga provinsi di bawah rasio nasional {fmt_id(rasio_nasional, 1)} dapat dibandingkan langsung dengan provinsi di atas acuan nasional (Tim Penyusun, 2026).")
    paragraph(doc, f"Peta choropleth dipakai karena variasi Puskesmas tanpa dokter 2024 memiliki pola geografis kuat, dengan nilai tertinggi {fmt_id(top_pct.iloc[0]['persen_puskesmas_tanpa_dokter'], 2)}% pada {top_pct.iloc[0]['provinsi']} dan nilai 0,00% pada beberapa provinsi seperti DKI Jakarta, DI Yogyakarta, Bali, Banten, dan Nusa Tenggara Barat (Tim Penyusun, 2026).")
    paragraph(doc, f"Scatter kuadran dipakai untuk menggabungkan dua indikator sekaligus, yaitu rasio dokter dan persentase Puskesmas tanpa dokter, sehingga {counts.get('Prioritas Penempatan', 0)} provinsi prioritas penempatan terlihat berbeda dari {counts.get('Relatif Baik', 0)} provinsi relatif baik (Tim Penyusun, 2026).")
    paragraph(doc, f"Stacked bar komposisi profesi dipakai karena Gini dokter spesialis {fmt_id(0.31121004878045355, 3)} lebih tinggi daripada Gini dokter umum {fmt_id(0.23083932614145417, 3)}, sehingga distribusi spesialis perlu dibaca terpisah dari dokter umum (Tim Penyusun, 2026).")
    paragraph(doc, "Prinsip proximity diterapkan melalui pengelompokan filter, KPI, dan panel visual dalam jarak yang konsisten, sedangkan prinsip similarity diterapkan melalui warna teal untuk kondisi relatif baik dan warna merah muda untuk kondisi prioritas (Ware, 2021 dan Tim Penyusun, 2026).")
    paragraph(doc, "Prinsip figure-ground diterapkan dengan latar putih, batas kartu tipis, dan grid chart rendah kontras agar titik data, bar, dan peta menjadi fokus utama pembacaan (Munzner, 2014 dan Tim Penyusun, 2026).")

    heading(doc, "3.3 Analisis Temuan Dashboard", 2)
    paragraph(doc, f"Rasio nasional tahun 2024 sebesar {fmt_id(rasio_nasional, 1)} dokter per 100.000 penduduk berada di bawah DKI Jakarta, Bali, Sulawesi Utara, DI Yogyakarta, Kepulauan Riau, Kalimantan Utara, Kalimantan Timur, dan Aceh (Tim Penyusun, 2026).")
    paragraph(doc, f"Papua memiliki rasio dokter terendah {fmt_id(low['rasio_dokter_100rb'], 1)} per 100.000 penduduk dan persentase Puskesmas tanpa dokter {fmt_id(low['persen_puskesmas_tanpa_dokter'], 2)}%, sehingga Papua masuk kelompok prioritas penempatan bersama Papua Barat, Maluku, Maluku Utara, Nusa Tenggara Timur, dan Kalimantan Tengah (Tim Penyusun, 2026).")
    paragraph(doc, f"Kelompok jumlah terbatas berisi {counts.get('Jumlah Terbatas', 0)} provinsi yang memiliki rasio dokter di bawah median tetapi persentase Puskesmas tanpa dokter tidak melewati acuan nasional, sehingga masalahnya lebih dekat ke jumlah relatif dokter dibanding kekosongan dokter di Puskesmas (Tim Penyusun, 2026).")
    paragraph(doc, "Panel tren perlu dibaca dengan batasan bahwa data jumlah dokter dan rasio dokter pada dataset dashboard hanya terisi untuk 2024, sehingga tren longitudinal yang paling valid dari 2021 sampai 2024 adalah jumlah Puskesmas dan persentase Puskesmas tanpa dokter (Tim Penyusun, 2026).")

    heading(doc, "3.4 Klasifikasi Kuadran Tahun 2024", 2)
    quadrant_rows = []
    quadrant_specs = [
        ("Relatif Baik", f"Rasio >= median {fmt_id(med_2024, 1)} dan % tanpa dokter <= {fmt_id(pct_2024, 1)}%"),
        ("Prioritas Penempatan", f"Rasio < median {fmt_id(med_2024, 1)} dan % tanpa dokter > {fmt_id(pct_2024, 1)}%"),
        ("Evaluasi Distribusi", f"Rasio >= median {fmt_id(med_2024, 1)} dan % tanpa dokter > {fmt_id(pct_2024, 1)}%"),
        ("Jumlah Terbatas", f"Rasio < median {fmt_id(med_2024, 1)} dan % tanpa dokter <= {fmt_id(pct_2024, 1)}%"),
    ]
    for label, criteria in quadrant_specs:
        provinces = with_rasio[with_rasio["kelompok"] == label]["provinsi"].tolist()
        quadrant_rows.append([label, criteria, str(len(provinces)), ", ".join(provinces) if provinces else "Tidak ada provinsi"])
    add_table(doc, ["Kelompok", "Kriteria", "Jumlah", "Provinsi"], quadrant_rows, widths=[1.35, 2.0, 0.65, 2.3], font_size=8)
    caption(doc, "Tabel 5. Klasifikasi kuadran provinsi tahun 2024")
    source_note(doc, "Sumber: data.csv dashboard, diolah penulis dengan median rasio dan persentase nasional tertimbang (Tim Penyusun, 2026).")

    # 4 recommendations
    doc.add_page_break()
    heading(doc, "4. Rekomendasi Bisnis / Solusi", 1)
    paragraph(doc, f"Prioritas pertama adalah provinsi kuadran prioritas penempatan, yaitu {', '.join(with_rasio[with_rasio['kelompok'] == 'Prioritas Penempatan']['provinsi'].tolist())}, karena provinsi tersebut memiliki rasio dokter di bawah median {fmt_id(med_2024, 1)} dan persentase Puskesmas tanpa dokter di atas {fmt_id(pct_2024, 1)}% (Tim Penyusun, 2026).")
    paragraph(doc, f"Prioritas kedua adalah empat daerah Papua baru yang belum memiliki nilai penduduk pada dataset dashboard, yaitu Papua Selatan, Papua Tengah, Papua Pegunungan, dan Papua Barat Daya, karena persentase Puskesmas tanpa dokter 2024 masing-masing mencapai {fmt_id(y2024[y2024.provinsi == 'Papua Selatan'].iloc[0].persen_puskesmas_tanpa_dokter, 2)}%, {fmt_id(y2024[y2024.provinsi == 'Papua Tengah'].iloc[0].persen_puskesmas_tanpa_dokter, 2)}%, {fmt_id(y2024[y2024.provinsi == 'Papua Pegunungan'].iloc[0].persen_puskesmas_tanpa_dokter, 2)}%, dan {fmt_id(y2024[y2024.provinsi == 'Papua Barat Daya'].iloc[0].persen_puskesmas_tanpa_dokter, 2)}% (Tim Penyusun, 2026).")
    paragraph(doc, f"Dashboard sebaiknya dipakai sebagai monitoring tahunan dengan target menurunkan estimasi Puskesmas tanpa dokter dari sekitar {fmt_id(unit_tanpa_dokter_2024, 0)} unit pada 2024 menuju angka yang lebih rendah pada tahun berikutnya (Tim Penyusun, 2026).")
    paragraph(doc, "Pengembangan data berikutnya perlu menambahkan jumlah dokter 2021 sampai 2023 ke dalam data.csv dashboard agar tren rasio dokter nasional tidak terbaca sebagai nilai kosong sebelum 2024 (Tim Penyusun, 2026).")
    paragraph(doc, "Pengambilan keputusan penempatan dokter sebaiknya memadukan dashboard ini dengan data kabupaten/kota, status terpencil atau sangat terpencil, dan regulasi penyelenggaraan Puskesmas karena Permenkes Nomor 19 Tahun 2024 menempatkan Puskesmas sebagai layanan kesehatan tingkat pertama di wilayah kerja tertentu (Kementerian Kesehatan RI, 2024a).")

    heading(doc, "5. Tautan", 1)
    paragraph(doc, "Dashboard lokal dapat diakses pada http://127.0.0.1:5173/ selama server Vite berjalan pada komputer pengembang (Tim Penyusun, 2026).")
    paragraph(doc, r"Repository lokal proyek berada pada C:\Users\moftt\OneDrive\Documents\GitHub\visdat dan tautan publik perlu diganti setelah dashboard dideploy ke layanan hosting yang dapat diakses dosen (Tim Penyusun, 2026).")

    heading(doc, "6. Kesimpulan", 1)
    paragraph(doc, f"Analisis dashboard menunjukkan bahwa tahun 2024 memiliki {fmt_id(total_dokter)} dokter, {fmt_id(total_puskesmas_2024)} Puskesmas, dan {fmt_id(pct_2024, 2)}% Puskesmas tanpa dokter pada dataset prioritas, sehingga masalah utama bukan hanya jumlah dokter nasional tetapi pemerataan antarprovinsi dan ketersediaan dokter di fasilitas primer (Tim Penyusun, 2026).")
    paragraph(doc, f"Tujuan analisis tercapai karena dashboard berhasil mengidentifikasi {counts.get('Prioritas Penempatan', 0)} provinsi prioritas penempatan, {counts.get('Jumlah Terbatas', 0)} provinsi jumlah terbatas, dan {counts.get('Relatif Baik', 0)} provinsi relatif baik berdasarkan rasio dokter serta persentase Puskesmas tanpa dokter (Tim Penyusun, 2026).")
    paragraph(doc, "Saran utama untuk penelitian berikutnya adalah melengkapi data penduduk daerah otonomi baru Papua dan mengisi data dokter 2021 sampai 2023 agar analisis tren dapat dilakukan untuk seluruh provinsi dan seluruh indikator utama (Tim Penyusun, 2026).")

    heading(doc, "Daftar Pustaka", 1)
    refs = [
        "Badan Pusat Statistik (2024) Jumlah Penduduk Menurut Provinsi di Indonesia (Ribu Jiwa), 2024. Available at: https://sulut.bps.go.id/id/statistics-table/2/OTU4IzI%3D/jumlah-penduduk-menurut-provinsi-di-indonesia.html (Accessed: 21 July 2026).",
        "Kementerian Kesehatan RI (2022) Profil Kesehatan Indonesia 2021. Available at: https://www.kemkes.go.id/app_asset/file_content_download/Profil-Kesehatan-Indonesia-2021.pdf (Accessed: 21 July 2026).",
        "Kementerian Kesehatan RI (2023) Profil Kesehatan Indonesia 2022. Available at: https://kemkes.go.id/app_asset/file_content_download/1702958336658115008345c5.53299420.pdf (Accessed: 21 July 2026).",
        "Kementerian Kesehatan RI (2024a) Peraturan Menteri Kesehatan Republik Indonesia Nomor 19 Tahun 2024 tentang Penyelenggaraan Pusat Kesehatan Masyarakat. Available at: https://renbut.kemkes.go.id/regulasi/Permenkes%20Nomor%2019%20Tahun%202024%20tentang%20Puskesmas.pdf (Accessed: 21 July 2026).",
        "Kementerian Kesehatan RI (2024b) Profil Kesehatan Indonesia 2023. Available at: https://kemkes.go.id/app_asset/file_content_download/172231123666a86244b83fd8.51637104.pdf (Accessed: 21 July 2026).",
        "Kementerian Kesehatan RI (2025) Profil Kesehatan Indonesia 2024. Available at: https://kemkes.go.id/id/profil-kesehatan-indonesia-2024 (Accessed: 21 July 2026).",
        "Kementerian Kesehatan RI (2026) SISDMK - Sistem Informasi Sumber Daya Manusia Kesehatan. Available at: https://sisdmk.kemkes.go.id/ (Accessed: 21 July 2026).",
        "Munzner, T. (2014) Visualization Analysis and Design. Boca Raton: CRC Press.",
        "Tim Penyusun (2026) Dataset Dashboard Disparitas Dokter dan Akses Puskesmas Indonesia 2021-2024. Unpublished CSV dataset prepared for UAS Visualisasi Data.",
        "Ware, C. (2021) Information Visualization: Perception for Design. 4th edn. Cambridge, MA: Morgan Kaufmann.",
    ]
    for ref in refs:
        p = paragraph(doc, ref, style="Normal")
        p.paragraph_format.first_line_indent = Inches(-0.3)
        p.paragraph_format.left_indent = Inches(0.3)

    # Appendices
    section_break(doc, landscape=True)
    heading(doc, "Lampiran A. Data Mentah Utama Dashboard", 1)
    raw_rows = []
    for row in df[["provinsi", "tahun", "penduduk", "jumlah_puskesmas", "persen_puskesmas_tanpa_dokter"]].itertuples(index=False):
        raw_rows.append([
            row.provinsi,
            str(row.tahun),
            fmt_id(row.penduduk, 0),
            fmt_id(row.jumlah_puskesmas, 0),
            fmt_id(row.persen_puskesmas_tanpa_dokter, 2) + "%",
        ])
    add_table(doc, ["Provinsi", "Tahun", "Penduduk", "Jumlah Puskesmas", "% Puskesmas tanpa dokter"], raw_rows, widths=[2.3, 0.7, 1.25, 1.25, 1.7], font_size=7.2)
    caption(doc, "Tabel 6. Data mentah utama dashboard 2021-2024")
    source_note(doc, "Sumber: data.csv dashboard, diolah penulis (Tim Penyusun, 2026).")

    doc.add_page_break()
    heading(doc, "Lampiran B. Variabel Dokter dan Turunan Tahun 2024", 1)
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
    add_table(doc, ["Provinsi", "Dokter umum", "Dokter spesialis", "Total dokter", "Rasio dokter", "Rasio Puskesmas", "Dokter/Puskesmas"], derived_rows, widths=[2.1, 1.05, 1.05, 1.05, 1.05, 1.05, 1.15], font_size=7.2)
    caption(doc, "Tabel 7. Variabel dokter dan turunan dashboard tahun 2024")
    source_note(doc, "Sumber: data.csv dashboard, diolah penulis (Tim Penyusun, 2026).")

    doc.add_page_break()
    heading(doc, "Lampiran C. Kamus Data", 1)
    add_table(doc, ["Kolom", "Deskripsi", "Tipe", "Skala", "Sumber", "Satuan"], dict_rows, widths=[1.45, 3.0, 1.0, 0.8, 1.1, 0.75], font_size=7.3)
    caption(doc, "Tabel 8. Kamus data lampiran")
    source_note(doc, "Sumber: data_dictionary.csv dashboard, diolah penulis (Tim Penyusun, 2026).")

    doc.add_page_break()
    heading(doc, "Lampiran D. Gambar Sumber Data Mentah", 1)
    source_images = [
        (DATA_DIR / "Persentase Puskesmas Tanpa Dokter Menurut Provinsi 2021.png", "Gambar 6. Sumber persentase Puskesmas tanpa dokter menurut provinsi tahun 2021"),
        (DATA_DIR / "Persentase Puskesmas Tanpa Dokter Menurut Provinsi 2022.png", "Gambar 7. Sumber persentase Puskesmas tanpa dokter menurut provinsi tahun 2022"),
        (DATA_DIR / "Persentase Puskesmas Tanpa Dokter Menurut Provinsi 2023.jpeg", "Gambar 8. Sumber persentase Puskesmas tanpa dokter menurut provinsi tahun 2023"),
        (DATA_DIR / "Persentase Puskesmas Tanpa Dokter Menurut Provinsi 2024.jpeg", "Gambar 9. Sumber persentase Puskesmas tanpa dokter menurut provinsi tahun 2024"),
        (DATA_DIR / "Jumlah Puskesmas PerProfinsi 2020 - 2024.jpeg", "Gambar 10. Sumber jumlah Puskesmas per provinsi tahun 2020-2024"),
    ]
    for idx, (img, cap) in enumerate(source_images):
        if idx:
            doc.add_page_break()
        add_picture(doc, img, 7.6, cap)
        source_note(doc, "Sumber: file mentah lampiran Data Data Visdat.")

    for i, img in enumerate(pdf_pages, start=1):
        doc.add_page_break()
        add_picture(doc, img, 7.7, f"Gambar {10 + i}. Cuplikan PDF jumlah nakes di faskes menurut provinsi halaman {i}")
        source_note(doc, "Sumber: Jumlah Nakes di Fakses Menurut Provinsi 2021-2024.pdf.")

    doc.add_page_break()
    heading(doc, "Lampiran E. Tautan Dashboard dan Repository Lokal", 1)
    paragraph(doc, "Dashboard lokal: http://127.0.0.1:5173/.", style="Normal")
    paragraph(doc, r"Folder proyek lokal: C:\Users\moftt\OneDrive\Documents\GitHub\visdat.", style="Normal")
    paragraph(doc, "Catatan: tautan publik perlu diganti setelah dashboard dideploy ke hosting yang dapat diakses dosen.", style="Normal")

    configure_footers(doc)
    doc.save(FINAL_DOCX)
    return FINAL_DOCX


if __name__ == "__main__":
    out = build_doc()
    print(out)
