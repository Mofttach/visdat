from __future__ import annotations

import hashlib
import zipfile
from io import BytesIO
from pathlib import Path

from docx import Document
from PIL import Image


ROOTS = [
    Path(r"C:\Users\moftt\Downloads\Template FINAL PROJECT INFORMATIKA UNU YOGYAKARTA.docx"),
    Path(r"C:\Users\moftt\Downloads\UAS Visualisasi Data.docx"),
    Path(r"C:\Users\moftt\Downloads\UAS Visualisasi Data (1).docx"),
]


def clean(text: str) -> str:
    return " ".join((text or "").split())


def inspect_docx(path: Path) -> None:
    print(f"\n=== {path.name} ===")
    print("sha256", hashlib.sha256(path.read_bytes()).hexdigest())
    doc = Document(str(path))
    print("paragraphs", len(doc.paragraphs), "tables", len(doc.tables), "inline_shapes", len(doc.inline_shapes))
    for i, section in enumerate(doc.sections):
        margins = [
            round(section.top_margin.inches, 3),
            round(section.bottom_margin.inches, 3),
            round(section.left_margin.inches, 3),
            round(section.right_margin.inches, 3),
        ]
        print(
            "section",
            i,
            "page",
            round(section.page_width.inches, 3),
            round(section.page_height.inches, 3),
            "margins",
            margins,
            "header/footer",
            round(section.header_distance.inches, 3),
            round(section.footer_distance.inches, 3),
        )

    print("\nparagraph sample")
    for i, paragraph in enumerate(doc.paragraphs[:260]):
        text = clean(paragraph.text)
        if text:
            print(f"{i:03d} | {paragraph.style.name} | align={paragraph.alignment} | {text[:220]}")
    if len(doc.paragraphs) > 260:
        print("... more paragraphs", len(doc.paragraphs) - 260)

    print("\ntables")
    for ti, table in enumerate(doc.tables[:12]):
        print("table", ti, "rows", len(table.rows), "cols", len(table.columns))
        for row in table.rows[:4]:
            cells = [clean(cell.text)[:80] for cell in row.cells]
            print(" | ".join(cells))

    print("\nmedia")
    with zipfile.ZipFile(path) as zf:
        media = [name for name in zf.namelist() if name.startswith("word/media/")]
        for name in media:
            data = zf.read(name)
            try:
                image = Image.open(BytesIO(data))
                print(name, image.size, image.mode, len(data))
            except Exception as exc:
                print(name, "unreadable", len(data), exc)


for item in ROOTS:
    inspect_docx(item)
