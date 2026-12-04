from html import escape
from pathlib import Path
import hashlib
import re
import shutil

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.opc.constants import RELATIONSHIP_TYPE
from docx.shared import Inches, Pt
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import HRFlowable, Paragraph, SimpleDocTemplate


BASE = Path(__file__).resolve().parent
ROOT = BASE.parent
SOURCE = BASE / "Meidie_Fei_Cyber_Security_Resume.md"
PDF_TARGET = ROOT / "assets" / "Meidie_Fei_Cyber_Security_Resume.pdf"
DOCX_TARGET = BASE / "generated" / "Meidie_Fei_Cyber_Security_Resume.docx"


def should_center(text: str) -> bool:
    return (
        text == "Melbourne, Australia"
        or text.startswith("IT Support and Junior Cyber Security |")
        or text.startswith("Email:")
        or text.startswith("Visa |")
        or text.startswith("Availability |")
    )


def clean_inline(text: str) -> str:
    text = text.replace("`", "")
    text = re.sub(r"\*\*(.*?)\*\*", r"\1", text)
    text = re.sub(r"\[(.*?)\]\((https?://.*?)\)", r"\1", text)
    return text.strip()


def add_hyperlink(paragraph, text: str, url: str) -> None:
    relationship_id = paragraph.part.relate_to(
        url,
        RELATIONSHIP_TYPE.HYPERLINK,
        is_external=True,
    )

    hyperlink = OxmlElement("w:hyperlink")
    hyperlink.set(qn("r:id"), relationship_id)

    run = OxmlElement("w:r")
    run_properties = OxmlElement("w:rPr")

    color = OxmlElement("w:color")
    color.set(qn("w:val"), "9E321B")
    run_properties.append(color)

    underline = OxmlElement("w:u")
    underline.set(qn("w:val"), "single")
    run_properties.append(underline)

    run.append(run_properties)
    text_node = OxmlElement("w:t")
    text_node.text = text
    run.append(text_node)
    hyperlink.append(run)
    paragraph._p.append(hyperlink)


def add_inline_content(paragraph, text: str) -> None:
    text = text.replace("`", "")
    pattern = re.compile(r"(\[([^\]]+)\]\((https?://[^)]+)\)|\*\*(.*?)\*\*)")
    position = 0

    for match in pattern.finditer(text):
        if match.start() > position:
            paragraph.add_run(text[position:match.start()])

        if match.group(2) and match.group(3):
            add_hyperlink(paragraph, match.group(2), match.group(3))
        else:
            run = paragraph.add_run(match.group(4))
            run.bold = True

        position = match.end()

    if position < len(text):
        paragraph.add_run(text[position:])


def build_docx() -> None:
    DOCX_TARGET.parent.mkdir(parents=True, exist_ok=True)
    doc = Document()
    section = doc.sections[0]
    section.top_margin = Inches(0.45)
    section.bottom_margin = Inches(0.45)
    section.left_margin = Inches(0.5)
    section.right_margin = Inches(0.5)

    normal = doc.styles["Normal"]
    normal.font.name = "Calibri"
    normal.font.size = Pt(8.8)
    normal.paragraph_format.space_after = Pt(2)
    normal.paragraph_format.line_spacing = 1.02

    for line in SOURCE.read_text(encoding="utf-8").splitlines():
        raw = line.rstrip()
        if not raw:
            continue

        if raw.startswith("# "):
            p = doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            run = p.add_run(clean_inline(raw[2:]))
            run.bold = True
            run.font.size = Pt(16)
            p.paragraph_format.space_after = Pt(2)
        elif raw.startswith("## "):
            p = doc.add_paragraph()
            run = p.add_run(clean_inline(raw[3:]).upper())
            run.bold = True
            run.font.size = Pt(10)
            p.paragraph_format.space_before = Pt(5)
            p.paragraph_format.space_after = Pt(2)
        elif raw.startswith("- "):
            p = doc.add_paragraph(style="List Bullet")
            p.paragraph_format.left_indent = Inches(0.18)
            p.paragraph_format.first_line_indent = Inches(-0.18)
            p.paragraph_format.space_after = Pt(1.5)
            add_inline_content(p, raw[2:].strip())
        else:
            p = doc.add_paragraph()
            p.paragraph_format.space_after = Pt(2)
            stripped = raw.strip()
            if stripped.startswith("**") and "**" in stripped[2:]:
                match = re.match(r"\*\*(.*?)\*\*(.*)", stripped)
                if match:
                    run = p.add_run(clean_inline(match.group(1)))
                    run.bold = True
                    add_inline_content(p, match.group(2))
                else:
                    add_inline_content(p, stripped)
            else:
                if should_center(stripped):
                    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                add_inline_content(p, stripped)

    doc.save(DOCX_TARGET)


def inline_markup(text: str) -> str:
    text = text.replace("`", "")
    parts = re.split(r"(\[.*?\]\(https?://.*?\)|\*\*.*?\*\*)", text)
    rendered = []
    for part in parts:
        if part.startswith("**") and part.endswith("**"):
            rendered.append(f"<b>{escape(part[2:-2])}</b>")
        elif part.startswith("[") and "](" in part and part.endswith(")"):
            match = re.match(r"\[(.*?)\]\((https?://.*?)\)", part)
            if match:
                rendered.append(
                    f'<a href="{escape(match.group(2))}" color="#9e321b">{escape(match.group(1))}</a>'
                )
            else:
                rendered.append(escape(part))
        else:
            rendered.append(escape(part))
    return "".join(rendered)


def styles():
    base = getSampleStyleSheet()
    return {
        "title": ParagraphStyle(
            "Title",
            parent=base["Title"],
            fontName="Helvetica-Bold",
            fontSize=15.5,
            leading=18,
            alignment=1,
            spaceAfter=2,
            textColor=colors.HexColor("#141917"),
        ),
        "subtitle": ParagraphStyle(
            "Subtitle",
            parent=base["BodyText"],
            fontName="Helvetica-Bold",
            fontSize=9,
            leading=11,
            alignment=1,
            spaceAfter=2,
            textColor=colors.HexColor("#9e321b"),
        ),
        "normal": ParagraphStyle(
            "Normal",
            parent=base["BodyText"],
            fontName="Helvetica",
            fontSize=8.3,
            leading=9.9,
            spaceAfter=2.0,
            textColor=colors.HexColor("#1c2420"),
        ),
        "center": ParagraphStyle(
            "Center",
            parent=base["BodyText"],
            fontName="Helvetica",
            fontSize=8.1,
            leading=9.8,
            alignment=1,
            spaceAfter=1.6,
            textColor=colors.HexColor("#3a4540"),
        ),
        "heading": ParagraphStyle(
            "Heading",
            parent=base["Heading2"],
            fontName="Helvetica-Bold",
            fontSize=8.8,
            leading=10.2,
            spaceBefore=5.5,
            spaceAfter=1.5,
            textColor=colors.HexColor("#141917"),
        ),
        "bullet": ParagraphStyle(
            "Bullet",
            parent=base["BodyText"],
            fontName="Helvetica",
            fontSize=8.2,
            leading=9.8,
            leftIndent=13,
            firstLineIndent=-7,
            bulletIndent=2,
            spaceAfter=1.4,
            textColor=colors.HexColor("#1c2420"),
        ),
    }


def build_pdf() -> str:
    PDF_TARGET.parent.mkdir(parents=True, exist_ok=True)
    doc = SimpleDocTemplate(
        str(PDF_TARGET),
        pagesize=A4,
        rightMargin=0.45 * inch,
        leftMargin=0.45 * inch,
        topMargin=0.38 * inch,
        bottomMargin=0.38 * inch,
        title="Meidie Fei - IT Support and Junior Cyber Security Resume",
        author="Meidie Fei",
        subject="Resume for IT Support, Junior Cyber Security, QA, and Technical Internships",
    )
    style_map = styles()
    story = []

    for line in SOURCE.read_text(encoding="utf-8").splitlines():
        raw = line.rstrip()
        if not raw:
            continue

        if raw.startswith("# "):
            story.append(Paragraph(inline_markup(raw[2:]), style_map["title"]))
        elif raw.startswith("## "):
            story.append(Paragraph(escape(raw[3:].upper()), style_map["heading"]))
            story.append(
                HRFlowable(
                    width="100%",
                    thickness=0.6,
                    color=colors.HexColor("#cfc8ba"),
                    spaceBefore=0,
                    spaceAfter=3,
                )
            )
        elif raw.startswith("- "):
            story.append(Paragraph(inline_markup(raw[2:]), style_map["bullet"], bulletText="-"))
        elif raw.startswith("IT Support and Junior Cyber Security |"):
            story.append(Paragraph(inline_markup(raw), style_map["subtitle"]))
        else:
            style = style_map["center"] if should_center(raw) else style_map["normal"]
            story.append(Paragraph(inline_markup(raw), style))

    doc.build(story)
    digest = hashlib.sha256(PDF_TARGET.read_bytes()).hexdigest()
    hashed_target = PDF_TARGET.with_name(f"{PDF_TARGET.stem}-{digest[:12]}.pdf")
    shutil.copy2(PDF_TARGET, hashed_target)
    return digest


def main() -> None:
    build_docx()
    digest = build_pdf()
    hashed_target = PDF_TARGET.with_name(f"{PDF_TARGET.stem}-{digest[:12]}.pdf")
    print(f"Wrote {PDF_TARGET}")
    print(f"Wrote {hashed_target}")
    print(f"SHA256 {digest.upper()}")
    print(f"Wrote {DOCX_TARGET}")


if __name__ == "__main__":
    main()
