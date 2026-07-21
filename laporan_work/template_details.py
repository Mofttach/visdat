from __future__ import annotations

from pathlib import Path

from docx import Document
from docx.oxml.ns import qn


DOCX = Path(r"C:\Users\moftt\Downloads\Template FINAL PROJECT INFORMATIKA UNU YOGYAKARTA.docx")
STYLES = ["Normal", "Paragraph", "H1", "Heading 1", "Heading 2", "Heading 3", "Heading 5", "List Paragraph"]


def fmt_len(value):
    if value is None:
        return None
    return {"pt": round(value.pt, 2), "in": round(value.inches, 3)}


def color_value(color):
    if not color:
        return None
    try:
        return str(color.rgb) if color.rgb else None
    except Exception:
        return None


doc = Document(str(DOCX))
print("STYLE DETAILS")
for name in STYLES:
    if name not in [style.name for style in doc.styles]:
        continue
    style = doc.styles[name]
    font = style.font
    pf = style.paragraph_format
    print("\n--", name, "--")
    print("font", font.name, "size", fmt_len(font.size), "bold", font.bold, "italic", font.italic, "color", color_value(font.color))
    print(
        "paragraph",
        "before",
        fmt_len(pf.space_before),
        "after",
        fmt_len(pf.space_after),
        "line",
        pf.line_spacing,
        "align",
        pf.alignment,
        "left",
        fmt_len(pf.left_indent),
        "first",
        fmt_len(pf.first_line_indent),
    )

print("\nCOVER RUNS")
for i, paragraph in enumerate(doc.paragraphs[:24]):
    text = " ".join((paragraph.text or "").split())
    if not text:
        continue
    print(f"\nP{i:03d} style={paragraph.style.name} align={paragraph.alignment} text={text}")
    for run in paragraph.runs:
        rtext = run.text.replace("\n", "\\n")
        if not rtext:
            continue
        rpr = run._element.rPr
        fonts = {}
        if rpr is not None and rpr.rFonts is not None:
            for key in ["ascii", "hAnsi", "eastAsia"]:
                value = rpr.rFonts.get(qn(f"w:{key}"))
                if value:
                    fonts[key] = value
        print(
            "  run",
            repr(rtext),
            "font",
            run.font.name,
            fonts,
            "size",
            fmt_len(run.font.size),
            "bold",
            run.bold,
            "italic",
            run.italic,
            "color",
            color_value(run.font.color),
        )
