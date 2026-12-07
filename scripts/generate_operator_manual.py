"""Build the versioned operator PDF from Markdown and isolated UI screenshots."""
from pathlib import Path
import re
from html import escape

from PIL import Image as PILImage
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import BaseDocTemplate, Frame, Image, PageBreak, PageTemplate, Paragraph, Spacer, Table, TableStyle

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'docs/manual/manual_operator_0.2.5.md'
OUTPUT = ROOT / 'output/pdf/ERGoSIGHT-Manual-Operator-0.2.5.pdf'
BLUE = colors.HexColor('#0077A8')
INK = colors.HexColor('#172C38')
MUTED = colors.HexColor('#526A76')
LINE = colors.HexColor('#D5E2E8')
FONT_PATHS = [Path('C:/Windows/Fonts'), Path('/usr/share/fonts/truetype/liberation2')]


def register_fonts():
    for directory in FONT_PATHS:
        names = ('arial.ttf', 'arialbd.ttf') if directory.name == 'Fonts' else ('LiberationSans-Regular.ttf', 'LiberationSans-Bold.ttf')
        if all((directory / name).exists() for name in names):
            for key, name in zip(('Manual', 'ManualBold'), names):
                pdfmetrics.registerFont(TTFont(key, str(directory / name)))
            pdfmetrics.registerFontFamily('Manual', normal='Manual', bold='ManualBold', italic='Manual', boldItalic='ManualBold')
            return
    raise RuntimeError('Install Arial or Liberation Sans to reproduce the manual typography.')


class Manual(BaseDocTemplate):
    def __init__(self):
        super().__init__(str(OUTPUT), pagesize=A4, leftMargin=18 * mm, rightMargin=18 * mm,
                         topMargin=23 * mm, bottomMargin=19 * mm, title='ERGoSIGHT - Manual Operator 0.2.5',
                         author='ERGoSIGHT', subject='Panduan operator, jaringan, assessment dan laporan')
        self.section_pages = []
        self.addPageTemplates(PageTemplate(id='manual', frames=[Frame(self.leftMargin, self.bottomMargin,
            self.width, self.height, leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)], onPage=self.decorate))

    def decorate(self, canvas, doc):
        canvas.saveState()
        if doc.page == 1:
            canvas.setFillColor(INK)
            canvas.rect(0, 0, A4[0], A4[1], fill=1, stroke=0)
            canvas.setFillColor(BLUE)
            canvas.rect(0, 0, 7 * mm, A4[1], fill=1, stroke=0)
        else:
            canvas.setStrokeColor(LINE)
            canvas.line(18 * mm, A4[1] - 17 * mm, A4[0] - 18 * mm, A4[1] - 17 * mm)
            canvas.setFont('ManualBold', 8)
            canvas.setFillColor(BLUE)
            canvas.drawString(18 * mm, A4[1] - 13 * mm, 'ERGoSIGHT / MANUAL OPERATOR')
            canvas.setFont('Manual', 8)
            canvas.setFillColor(MUTED)
            canvas.drawRightString(A4[0] - 18 * mm, A4[1] - 13 * mm, '0.2.5  |  6 Desember 2026')
            canvas.line(18 * mm, 14 * mm, A4[0] - 18 * mm, 14 * mm)
            canvas.drawString(18 * mm, 10 * mm, 'Handover / screenshot dan angka demonstrasi')
            canvas.drawRightString(A4[0] - 18 * mm, 10 * mm, str(doc.page))
        canvas.restoreState()

    def afterFlowable(self, flowable):
        if getattr(flowable, 'section_key', None):
            key = flowable.section_key
            self.canv.bookmarkPage(key)
            self.canv.addOutlineEntry(flowable.getPlainText(), key, level=0)
            self.section_pages.append((key, self.page))


def build():
    register_fonts()
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    styles = {
        'title': ParagraphStyle('title', fontName='ManualBold', fontSize=22, leading=28, textColor=INK, spaceAfter=17),
        'body': ParagraphStyle('body', fontName='Manual', fontSize=10.5, leading=15, textColor=INK, spaceAfter=10),
        'item': ParagraphStyle('item', fontName='Manual', fontSize=10.5, leading=15, textColor=INK, leftIndent=13, firstLineIndent=-13, spaceAfter=9),
        'caption': ParagraphStyle('caption', fontName='Manual', fontSize=8.5, leading=12, textColor=MUTED, spaceBefore=5, spaceAfter=14),
        'warning': ParagraphStyle('warning', fontName='Manual', fontSize=10, leading=14, textColor=INK, borderPadding=10,
                                  backColor=colors.HexColor('#FFF4DB'), spaceBefore=6, spaceAfter=15),
        'toc': ParagraphStyle('toc', fontName='Manual', fontSize=10, leading=14, textColor=INK),
    }
    sections = []
    for chunk in SOURCE.read_text(encoding='utf-8').split('\n## ')[1:]:
        heading, body = chunk.split('\n', 1)
        sections.append((heading.strip(), body.strip()))
    assert len(sections) == 27, 'Update contents pagination when the manual structure changes.'
    doc = Manual()
    story = [Spacer(1, 13 * mm)]
    logo = ROOT / 'logo.png'
    width, height = PILImage.open(logo).size
    story.append(Image(str(logo), width=100 * mm, height=100 * mm * height / width))
    cover = ParagraphStyle('cover', fontName='ManualBold', fontSize=32, leading=39, textColor=colors.white, spaceAfter=18)
    cover_body = ParagraphStyle('coverBody', fontName='Manual', fontSize=13, leading=20, textColor=colors.HexColor('#D3E5ED'))
    story += [Spacer(1, 16 * mm), Paragraph('Manual Operator', cover),
              Paragraph('Instalasi. Koneksi. Assessment.<br/>Review dan dokumentasi hasil.', cover_body), Spacer(1, 19 * mm),
              Paragraph('VERSI 0.2.5 / HANDOVER<br/>6 Desember 2026', cover_body), Spacer(1, 12 * mm),
              Paragraph('Untuk operator dan calon pengguna<br/>Dilengkapi 18 screenshot antarmuka aplikasi', cover_body), PageBreak(),
              Paragraph('Daftar Isi', styles['title']),
              Paragraph('Ikuti urutan untuk pemakaian pertama. Untuk operasi harian, mulai dari pemeriksaan perangkat dan sesi. Daftar isi dapat diklik.', styles['body'])]
    rows = []
    for i, (heading, _) in enumerate(sections):
        key = 'section-' + str(i)
        rows.append([Paragraph(f'<link href="#{key}" color="#0077A8">{escape(heading)}</link>', styles['toc']), str(i + 3)])
    table = Table(rows, colWidths=[doc.width - 25, 25], hAlign='LEFT')
    table.setStyle(TableStyle([('FONTNAME', (0, 0), (-1, -1), 'Manual'), ('FONTSIZE', (0, 0), (-1, -1), 10),
                               ('ALIGN', (1, 0), (1, -1), 'RIGHT'), ('TEXTCOLOR', (1, 0), (1, -1), MUTED),
                               ('VALIGN', (0, 0), (-1, -1), 'TOP'), ('LEFTPADDING', (0, 0), (-1, -1), 0),
                               ('TOPPADDING', (0, 0), (-1, -1), 4), ('BOTTOMPADDING', (0, 0), (-1, -1), 4)]))
    story += [table, PageBreak()]
    screenshots = []
    for i, (heading, body) in enumerate(sections):
        title = Paragraph(escape(heading), styles['title'])
        title.section_key = 'section-' + str(i)
        story.append(title)
        for paragraph in body.split('\n\n'):
            match = re.fullmatch(r'!\[(.*?)\]\((.*?)\)', paragraph)
            if match:
                caption, relative = match.groups()
                path = SOURCE.parent / relative
                assert path.is_file(), path
                w, h = PILImage.open(path).size
                scale = min(doc.width / w, 116 * mm / h)
                img = Image(str(path), width=w * scale, height=h * scale)
                img.hAlign = 'CENTER'
                story.extend([img, Paragraph('Gambar demo. ' + escape(caption), styles['caption'])])
                screenshots.append(path)
            elif paragraph.startswith('! '):
                story.append(Paragraph(escape(paragraph[2:]), styles['warning']))
            elif paragraph.startswith('- ') or re.match(r'^\d+\. ', paragraph):
                for item in paragraph.splitlines():
                    story.append(Paragraph(escape(item), styles['item']))
            else:
                story.append(Paragraph(escape(paragraph), styles['body']))
        if i < len(sections) - 1:
            story.append(PageBreak())
    doc.build(story)
    expected = [('section-' + str(i), i + 3) for i in range(len(sections))]
    assert doc.section_pages == expected, f'Content overflow changed pagination: {doc.section_pages}'
    import fitz
    with fitz.open(OUTPUT) as pdf:
        assert len(pdf) == len(sections) + 2
        assert len(screenshots) == 18
        assert len(pdf.get_toc()) == len(sections)
        assert len(pdf[1].get_links()) == len(sections)
        for page in pdf:
            assert page.get_text().strip(), f'Empty page {page.number + 1}'
            for block in page.get_text('blocks'):
                assert block[0] >= 0 and block[2] <= A4[0] + 1 and block[1] >= 0 and block[3] <= A4[1] + 1, (page.number, block)
    print(f'{OUTPUT}: {len(sections) + 2} pages, {len(screenshots)} screenshots; pagination and links verified')


if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--handover', action='store_true', help='Also refresh the existing local installer handover ZIP.')
    args = parser.parse_args()
    build()
    if args.handover:
        import hashlib
        import shutil
        from zipfile import ZipFile, ZIP_DEFLATED
        release = ROOT / 'desktop/installer/release-0.2.5'
        folder = release / 'handover'
        installer = folder / 'ERGoSIGHT-Setup-0.2.5.exe'
        expected = '2497dfba159a63244774129baa2b2fd84fba59db72eb91521463afe50e02c18e'
        assert installer.is_file(), 'Build the 0.2.5 installer handover first.'
        assert hashlib.sha256(installer.read_bytes()).hexdigest() == expected, 'Unexpected installer; verify delivery before packaging.'
        shutil.copy2(OUTPUT, folder / OUTPUT.name)
        for name in ('handover_0.2.5.md', 'handover_delivery_2026-12-06.md', 'network_setup_0.2.4.md', 'device_handover_transfer.md'):
            shutil.copy2(ROOT / 'docs' / name, folder / name)
        files = sorted(path for path in folder.iterdir() if path.is_file() and path.name != 'SHA256SUMS.txt')
        checksums = ''.join(f'{hashlib.sha256(path.read_bytes()).hexdigest()}  {path.name}\n' for path in files)
        (folder / 'SHA256SUMS.txt').write_text(checksums, encoding='ascii')
        target = release / 'ERGoSIGHT-Handover-0.2.5.zip'
        temporary = target.with_suffix('.tmp.zip')
        with ZipFile(temporary, 'w', ZIP_DEFLATED) as archive:
            for path in [*files, folder / 'SHA256SUMS.txt']:
                archive.write(path, arcname=path.name)
        with ZipFile(temporary) as archive:
            assert archive.testzip() is None
            assert archive.read(OUTPUT.name) == OUTPUT.read_bytes()
            assert hashlib.sha256(archive.read(installer.name)).hexdigest() == expected
        temporary.replace(target)
        print(f'Handover ZIP verified: {target}; installer binary unchanged')
