"""Builds the downloadable customer privacy policy (docs/AFX-Privacy-and-Data-Collection.pdf) from privacy.html,
so the page and the PDF always say the same thing. Run it again whenever privacy.html changes:

    pip install reportlab
    python tools/make-privacy-pdf.py

It uses Arial from the Windows fonts folder (edit FONT_DIR for another machine).
"""
import os, re
from html.parser import HTMLParser
from xml.sax.saxutils import escape
from reportlab.lib.pagesizes import letter
from reportlab.lib.units import inch
from reportlab.lib.colors import HexColor
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import BaseDocTemplate, PageTemplate, Frame, Paragraph, Spacer, ListFlowable, ListItem, Image, HRFlowable
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'privacy.html')
OUT = os.path.join(ROOT, 'docs', 'AFX-Privacy-and-Data-Collection.pdf')
LOGO = os.path.join(ROOT, 'img', 'afx-logo-color.png')
FONT_DIR = 'C:/Windows/Fonts/'

# ---------- read the page: heading, lede, date, then h2 / p / ul blocks (inline <b>, <a>, <code> kept)
class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.blocks = []; self.cur = None; self.kind = None; self.li = None; self.inlist = False; self.main = False; self.href = None
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'main': self.main = True
        if not self.main: return
        cls = a.get('class', '')
        if tag == 'h1': self.cur, self.kind = [], 'h1'
        elif tag == 'h2': self.cur, self.kind = [], 'h2'
        elif tag == 'p': self.cur, self.kind = [], 'p:' + cls
        elif tag == 'ul': self.inlist = True; self.blocks.append(('ul', []))
        elif tag == 'li': self.cur, self.kind = [], 'li'
        elif tag == 'b': self.cur is not None and self.cur.append('<b>')
        elif tag == 'code': self.cur is not None and self.cur.append('<font face="Courier">')
        elif tag == 'a':
            self.href = a.get('href', '')
            if self.cur is not None: self.cur.append(f'<a href="{escape(self.href)}" color="#4d6140"><u>')
    def handle_endtag(self, tag):
        if not self.main: return
        if tag == 'main': self.main = False
        elif tag == 'b': self.cur is not None and self.cur.append('</b>')
        elif tag == 'code': self.cur is not None and self.cur.append('</font>')
        elif tag == 'a': self.cur is not None and self.cur.append('</u></a>')
        elif tag == 'ul': self.inlist = False
        elif tag in ('h1', 'h2', 'p', 'li') and self.cur is not None:
            text = re.sub(r'\s+', ' ', ''.join(self.cur)).strip()
            if self.kind == 'li': self.blocks[-1][1].append(text)
            else: self.blocks.append((self.kind, text))
            self.cur = None
    def handle_data(self, data):
        if self.main and self.cur is not None: self.cur.append(escape(data))

pg = Page(); pg.feed(open(SRC, encoding='utf-8').read())
blocks = pg.blocks

# ---------- fonts and styles
for n, f in (('Arial', 'arial.ttf'), ('Arial-Bold', 'arialbd.ttf'), ('Arial-Italic', 'ariali.ttf'), ('Arial-BoldItalic', 'arialbi.ttf')): pdfmetrics.registerFont(TTFont(n, FONT_DIR + f))
pdfmetrics.registerFontFamily('Arial', normal='Arial', bold='Arial-Bold', italic='Arial-Italic', boldItalic='Arial-BoldItalic')
FOREST, SOFT, TEXT = HexColor('#1c3019'), HexColor('#3b4937'), HexColor('#222222')
st = {
    'eyebrow': ParagraphStyle('eyebrow', fontName='Arial-Bold', fontSize=9, leading=12, textColor=HexColor('#4d6140'), spaceAfter=4),
    'h1': ParagraphStyle('h1', fontName='Arial-Bold', fontSize=24, leading=27, textColor=FOREST, spaceAfter=6),
    'lede': ParagraphStyle('lede', fontName='Arial', fontSize=12, leading=17, textColor=SOFT, spaceAfter=4),
    'upd': ParagraphStyle('upd', fontName='Arial', fontSize=9.5, leading=13, textColor=SOFT, spaceAfter=4),
    'h2': ParagraphStyle('h2', fontName='Arial-Bold', fontSize=13.5, leading=16, textColor=FOREST, spaceBefore=14, spaceAfter=4, keepWithNext=1),
    'p': ParagraphStyle('p', fontName='Arial', fontSize=10.5, leading=14.6, textColor=TEXT, spaceAfter=6),
    'li': ParagraphStyle('li', fontName='Arial', fontSize=10.5, leading=14.2, textColor=TEXT),
}

def footer(c, d):
    c.saveState(); c.setFont('Arial', 7.8); c.setFillColor(HexColor('#777777'))
    c.drawString(0.85 * inch, 0.5 * inch, 'AFX Island Developments  |  Privacy and data collection')
    c.drawRightString(letter[0] - 0.85 * inch, 0.5 * inch, f'Page {d.page}')
    c.restoreState()

os.makedirs(os.path.dirname(OUT), exist_ok=True)
doc = BaseDocTemplate(OUT, pagesize=letter, leftMargin=0.85 * inch, rightMargin=0.85 * inch, topMargin=0.75 * inch, bottomMargin=0.85 * inch,
                      title='AFX Island Developments: Privacy and data collection', author='AFX Island Developments', subject='Customer privacy policy')
doc.addPageTemplates([PageTemplate(id='p', frames=[Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)], onPage=footer)])

S = [Image(LOGO, width=2.0 * inch, height=2.0 * inch * 344 / 771, hAlign='LEFT'), Spacer(1, 8)]
for kind, val in blocks:
    if kind == 'p:actions': continue                       # the Download button on the page
    elif kind == 'p:eyebrow': S.append(Paragraph('<font>' + val.upper() + '</font>', st['eyebrow']))
    elif kind == 'h1': S.append(Paragraph(val.upper(), st['h1']))
    elif kind == 'p:lede': S.append(Paragraph(val, st['lede']))
    elif kind == 'p:updated': S.append(Paragraph(val, st['upd'])); S.append(HRFlowable(width='100%', thickness=0.8, color=HexColor('#c9bfa6'), spaceBefore=6, spaceAfter=2))
    elif kind == 'h2': S.append(Paragraph(val, st['h2']))
    elif kind.startswith('p'): S.append(Paragraph(val, st['p']))
    elif kind == 'ul':
        S.append(ListFlowable([ListItem(Paragraph(i, st['li']), leftIndent=15, spaceAfter=3.5) for i in val], bulletType='bullet', start='\u2022', leftIndent=15, bulletFontSize=9, bulletOffsetY=-0.5))
        S.append(Spacer(1, 4))
doc.build(S)
print('wrote', OUT)
