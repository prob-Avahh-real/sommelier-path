#!/usr/bin/env python3
"""从 docs/交付说明.md 生成 HTML（用于打印 PDF）与 DOCX。
Run: .venv-docs/bin/python scripts/make_delivery_docs.py
"""
import os
import re
from bs4 import BeautifulSoup, NavigableString, Tag
from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor
import markdown

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MD_PATH = os.path.join(ROOT, "docs", "交付说明.md")
HTML_PATH = os.path.join(ROOT, "docs", "交付说明.html")
DOCX_PATH = os.path.join(ROOT, "docs", "交付说明.docx")
ICON_PATH = os.path.join(ROOT, "icons", "icon-512.png")

WINE = "7A2340"
WINE_DARK = "2A0D19"
GOLD = "BF9C57"
INK = "2A1D18"
MUTED = "7C6A60"
LINE = "D9C9B3"


def read_source():
    with open(MD_PATH, encoding="utf-8") as f:
        return f.read()


def build_fragment(text):
    md = markdown.Markdown(extensions=["tables", "toc", "sane_lists", "fenced_code"], extension_configs={
        "toc": {"toc_depth": "2", "permalink": False}
    })
    html = md.convert(text)
    soup = BeautifulSoup(html, "html.parser")
    # 封面已经承担标题，正文去掉首个 h1 和紧随的说明行/引用
    h1 = soup.find("h1")
    if h1:
        h1.decompose()
    for p in soup.find_all("p", limit=2):
        if p.get_text(strip=True).startswith("交付说明") or not p.get_text(strip=True):
            p.decompose()
    bq = soup.find("blockquote")
    if bq:
        bq.decompose()
    toc = []

    def walk(tokens):
        for token in tokens:
            if token.get("level") == 2:
                toc.append((token["name"], token["id"]))
            walk(token.get("children", []))

    walk(md.toc_tokens)
    return soup, toc


def figure_toc(toc):
    items = "".join(
        '<li><a href="#{id}"><span>{name}</span><i></i></a></li>'.format(
            id=id_, name=name.replace("&amp;", "&")
        ) for name, id_ in toc
    )
    return '<ol class="toc-list">' + items + "</ol>"


CSS = """
:root {
  --wine: #7A2340; --wine-dark: #2A0D19; --wine-deep: #1C0911;
  --paper: #FBF6EB; --paper-2: #F3E8D5; --ink: #2A1D18; --muted: #7C6A60;
  --gold: #BF9C57; --gold-2: #E5D2A3; --line: #D9C9B3; --seal: #9C2F2A;
}
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body {
  color: var(--ink);
  font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  font-size: 10.2pt;
  line-height: 1.75;
  background: #fff;
}
@page { size: A4; margin: 16mm 15mm 15mm; }
h1, h2, h3 { font-family: "Songti SC", "STSong", "Noto Serif SC", serif; }
a { color: var(--wine); text-decoration: none; }
strong { font-weight: 600; }
p { margin: 0 0 6pt; }
ul, ol { margin: 0 0 8pt; padding-left: 17px; }
li { margin: 2px 0; }
hr { border: 0; border-top: 1px solid var(--line); margin: 14px 0; }

.cover {
  min-height: 238mm;
  padding: 17mm 16mm;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  color: var(--paper);
  background:
    radial-gradient(120% 80% at 15% 0%, #4A152A 0%, transparent 62%),
    radial-gradient(100% 70% at 100% 100%, #33101F 0%, transparent 60%),
    var(--wine-deep);
  page-break-after: always;
  position: relative;
  overflow: hidden;
}
.cover::after {
  content: "";
  position: absolute;
  inset: 7mm;
  border: 1px solid rgba(229, 210, 163, .32);
  pointer-events: none;
}
.cover-top { display: flex; justify-content: space-between; letter-spacing: .2em; font-size: 8pt; color: var(--gold); }
.cover-main { padding: 2mm 0 0 2mm; }
.cover-seal {
  width: 21mm; height: 21mm; border: 1.5px solid rgba(229,210,163,.6); border-radius: 50%;
  display: grid; place-items: center; font-family: "Songti SC", serif; font-size: 30pt;
  color: var(--gold-2); margin-bottom: 12mm; position: relative;
}
.cover-seal::after { content: ""; position: absolute; inset: 2mm; border: 1px solid rgba(229,210,163,.35); border-radius: 50%; }
.cover h1 {
  margin: 0 0 4mm;
  font-size: 46pt;
  line-height: 1.2;
  font-weight: 600;
  letter-spacing: .06em;
  color: var(--paper);
}
.cover h1 em {
  display: block;
  margin-top: 3mm;
  color: var(--gold-2);
  font-style: normal;
  font-size: 29pt;
  letter-spacing: .04em;
}
.cover .subtitle { font-family: "Songti SC", serif; font-size: 17pt; color: rgba(246,239,226,.82); margin-bottom: 8mm; }
.cover .tagline { max-width: 135mm; color: rgba(246,239,226,.62); font-size: 10.5pt; line-height: 1.9; }
.cover-bottom { display: flex; justify-content: space-between; align-items: flex-end; gap: 10mm; }
.cover-meta { font-size: 8.5pt; line-height: 2; color: rgba(246,239,226,.66); letter-spacing: .04em; }
.cover-label {
  width: 58mm; padding: 5mm; border: 1px solid rgba(229,210,163,.45);
  background: var(--paper); color: var(--wine); text-align: center;
  box-shadow: inset 0 0 0 1.5mm rgba(191,156,87,.14);
}
.cover-label .brand { font-size: 6.5pt; letter-spacing: .18em; color: var(--gold); }
.cover-label .glyph { font-family: "Songti SC", serif; font-size: 32pt; color: var(--seal); margin: 2mm 0; }
.cover-label .small { font-family: "Songti SC", serif; font-size: 8.5pt; letter-spacing: .15em; color: var(--muted); }

.summary-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4mm; margin: 5mm 0 8mm; }
.summary-card { border-top: 2px solid var(--gold); background: var(--paper); padding: 3.5mm 3mm; page-break-inside: avoid; }
.summary-card strong { display: block; font-family: Georgia, serif; font-size: 19pt; color: var(--wine); line-height: 1.2; }
.summary-card span { display: block; margin-top: 1mm; font-size: 8pt; color: var(--muted); letter-spacing: .06em; }

.toc-title { font-family: "Songti SC", serif; font-size: 19pt; font-weight: 600; color: var(--wine); border-bottom: 1px solid var(--line); padding-bottom: 2mm; margin: 0 0 5mm; }
.toc-list { list-style: none; padding: 0; margin: 0; columns: 2; column-gap: 12mm; }
.toc-list li { break-inside: avoid; margin: 0 0 3mm; }
.toc-list a { display: flex; align-items: baseline; gap: 2mm; font-size: 10pt; color: var(--ink); }
.toc-list a span { white-space: nowrap; }
.toc-list a i { flex: 1; border-bottom: 1px dotted var(--line); transform: translateY(-2px); }
.verdict { margin-top: 10mm; padding: 4.5mm 5mm; border: 1px solid var(--line); border-top: 3px solid var(--wine); background: var(--paper); page-break-inside: avoid; }
.verdict-head { font-family: "Songti SC", serif; font-size: 12pt; font-weight: 600; color: var(--wine); margin-bottom: 2mm; }
.verdict p { margin: 0; font-size: 9.5pt; line-height: 1.8; }
.verdict-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4mm; margin-top: 3mm; }
.verdict-grid div { padding-left: 3mm; border-left: 2px solid var(--gold); }
.verdict-grid strong { display: block; font-size: 8pt; letter-spacing: .1em; color: var(--muted); font-weight: 500; }
.verdict-grid span { display: block; margin-top: 1mm; font-size: 9pt; line-height: 1.65; color: var(--ink); }
.read-guide { display: flex; gap: 6mm; margin-top: 6mm; padding-top: 4mm; border-top: 1px solid var(--line); }
.read-guide span { flex: 0 0 18mm; font-family: "Songti SC", serif; font-size: 10pt; color: var(--gold); }
.read-guide p { margin: 0; font-size: 9pt; line-height: 1.75; color: var(--muted); }
.page-break { page-break-after: always; }

.doc { padding-top: 1mm; }
.doc h2 {
  font-size: 16pt; font-weight: 600; color: var(--wine); margin: 9mm 0 4mm;
  padding-bottom: 2mm; border-bottom: 1px solid var(--line);
  page-break-after: avoid; break-after: avoid;
}
.doc h2:first-child { margin-top: 0; }
.doc h3 { font-size: 12pt; font-weight: 600; color: var(--wine-dark); margin: 6mm 0 2.5mm; page-break-after: avoid; }
.doc p { margin-bottom: 2.5mm; }
.doc table { width: 100%; border-collapse: collapse; margin: 3mm 0 5mm; font-size: 9.2pt; page-break-inside: avoid; }
.doc th, .doc td { border: 1px solid var(--line); padding: 2.2mm 2.5mm; vertical-align: top; line-height: 1.6; }
.doc th { background: var(--paper-2); color: var(--wine-dark); font-weight: 600; text-align: left; }
.doc tr:nth-child(even) td { background: #FDFAF3; }
.doc blockquote { margin: 4mm 0; padding: 3mm 4mm; border-left: 3px solid var(--gold); background: var(--paper); color: var(--muted); }
.doc pre { margin: 3mm 0 5mm; padding: 3.5mm 4mm; background: var(--paper); border-left: 3px solid var(--wine); font-family: Menlo, Consolas, monospace; font-size: 8.3pt; line-height: 1.65; white-space: pre-wrap; page-break-inside: avoid; }
.doc code { font-family: Menlo, Consolas, monospace; font-size: 8.8pt; background: var(--paper-2); padding: 0 1mm; }
.doc ul, .doc ol { margin: 2mm 0 4mm; padding-left: 5mm; }
.doc li { margin: 1mm 0; }
.doc li::marker { color: var(--gold); }
.doc strong { color: var(--wine-dark); }
.doc hr { margin: 6mm 0; }
"""


def build_html(fragment_soup, toc):
    content = "".join(str(x) for x in fragment_soup.contents)
    html = """<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<title>酒途 · 交付说明 v1.0</title>
<style>{css}</style></head>
<body>
<section class="cover">
  <div class="cover-top"><span>SOMMELIER PATH</span><span>DELIVERY NOTE · 2026</span></div>
  <div class="cover-main">
    <div class="cover-seal">侍</div>
    <h1>酒途<em>红酒师自我养成计划</em></h1>
    <div class="subtitle">交付说明 · v1.0</div>
    <p class="tagline">一个离线优先的侍酒师成长系统：把每日品鉴、间隔复习、盲品推理、技能成长合成一套可积累的手感。</p>
  </div>
  <div class="cover-bottom">
    <div class="cover-meta">Android APK · PWA · 手表模式<br>2026-12-02 · 19 / 19 tests<br>数据只存本机 · 可导出备份</div>
    <div class="cover-label"><div class="brand">EST. 2026</div><div class="glyph">侍</div><div class="small">SOMMELIER</div></div>
  </div>
</section>

<section class="page-break">
  <h2 class="toc-title">交付速览</h2>
  <div class="summary-grid">
    <div class="summary-card"><strong>65</strong><span>知识卡</span></div>
    <div class="summary-card"><strong>16</strong><span>盲品题</span></div>
    <div class="summary-card"><strong>18</strong><span>技能节点</span></div>
    <div class="summary-card"><strong>4.3 MB</strong><span>Android APK</span></div>
  </div>
  <h2 class="toc-title" style="margin-top:8mm">目录</h2>
  <div class="toc">{toc}</div>
  <div class="verdict">
    <div class="verdict-head">验收结论</div>
    <p>M0–M3 已完成；手机端闭环、离线 PWA、手表模式与 APK 打包均有实测证据。唯一未完成项是真实指环/手杖硬件验证，已在 README 与本文中显式标注。</p>
    <div class="verdict-grid">
      <div><strong>已验收</strong><span>19 / 19 tests · 5 条浏览器流程 · 3 个视口 · APK 打包</span></div>
      <div><strong>唯一缺口</strong><span>指环 / 手杖真机传感器</span></div>
    </div>
  </div>
  <div class="read-guide"><span>怎么读</span><p>先看「交付一览」与「验证记录」，再看「核心循环」与「成长规则」；想扩展功能，直接看「架构」与「文件清单」。</p></div>
</section>

<section class="doc">
{content}
</section>
</body></html>""".format(css=CSS, toc=toc, content=content)
    with open(HTML_PATH, "w", encoding="utf-8") as f:
        f.write(html)
    print("✓", HTML_PATH)


def set_cell_shading(cell, fill):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:fill"), fill)
    tcPr.append(shd)


def set_cell_margins(cell, top=80, bottom=80, left=110, right=110):
    tc = cell._tc
    tcPr = tc.get_or_add_tcPr()
    tcMar = tcPr.first_child_found_in("w:tcMar")
    if tcMar is None:
        tcMar = OxmlElement("w:tcMar")
        tcPr.append(tcMar)
    for tag, value in (("top", top), ("bottom", bottom), ("start", left), ("end", right)):
        node = tcMar.find(qn("w:" + tag))
        if node is None:
            node = OxmlElement("w:" + tag)
            tcMar.append(node)
        node.set(qn("w:w"), str(value))
        node.set(qn("w:type"), "dxa")


def add_page_number(paragraph):
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = paragraph.add_run("酒途 · 交付说明 v1.0    ")
    run.font.size = Pt(8)
    run.font.color.rgb = RGBColor(0x7C, 0x6A, 0x60)
    run = paragraph.add_run()
    fld_begin = OxmlElement("w:fldChar")
    fld_begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = "PAGE"
    fld_end = OxmlElement("w:fldChar")
    fld_end.set(qn("w:fldCharType"), "end")
    run._r.append(fld_begin)
    run._r.append(instr)
    run._r.append(fld_end)
    run.font.size = Pt(8)
    run.font.color.rgb = RGBColor(0x7C, 0x6A, 0x60)


def set_east_asia(run, font_name):
    rPr = run._element.get_or_add_rPr()
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.append(rFonts)
    rFonts.set(qn("w:eastAsia"), font_name)
    rFonts.set(qn("w:ascii"), font_name)
    rFonts.set(qn("w:hAnsi"), font_name)


def add_inline(paragraph, node, bold=False, italic=False):
    if isinstance(node, NavigableString):
        text = str(node)
        if text.strip() or text:
            run = paragraph.add_run(text)
            run.bold = bold or None
            run.italic = italic or None
        return
    if not isinstance(node, Tag):
        return
    name = node.name
    if name in ("strong", "b"):
        for child in node.children:
            add_inline(paragraph, child, True, italic)
    elif name in ("em", "i"):
        for child in node.children:
            add_inline(paragraph, child, bold, True)
    elif name == "code":
        run = paragraph.add_run(node.get_text())
        run.font.name = "Menlo"
        run.font.size = Pt(9)
        run.font.color.rgb = RGBColor(0x7A, 0x23, 0x40)
    elif name == "br":
        paragraph.add_run().add_break()
    elif name == "a":
        for child in node.children:
            add_inline(paragraph, child, bold, italic)
    else:
        for child in node.children:
            add_inline(paragraph, child, bold, italic)


def add_paragraph(doc, node, style=None):
    p = doc.add_paragraph(style=style)
    add_inline(p, node)
    p.paragraph_format.space_after = Pt(5)
    p.paragraph_format.line_spacing = 1.55
    return p


def add_code(doc, node):
    p = doc.add_paragraph()
    run = p.add_run(node.get_text())
    run.font.name = "Menlo"
    run.font.size = Pt(8.5)
    run.font.color.rgb = RGBColor(0x2A, 0x1D, 0x18)
    set_east_asia(run, "Menlo")
    p.paragraph_format.left_indent = Cm(0.2)
    p.paragraph_format.space_before = Pt(3)
    p.paragraph_format.space_after = Pt(7)
    p.paragraph_format.line_spacing = 1.3
    shd = OxmlElement("w:shd")
    shd.set(qn("w:fill"), "F7F0E3")
    p._p.get_or_add_pPr().append(shd)


def add_table(doc, table_tag):
    rows = table_tag.find_all("tr")
    if not rows:
        return
    cols = max(len(r.find_all(["th", "td"])) for r in rows)
    table = doc.add_table(rows=0, cols=cols)
    table.style = "Table Grid"
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = True
    for ri, tr in enumerate(rows):
        cells = tr.find_all(["th", "td"])
        row = table.add_row()
        row._tr.get_or_add_trPr().append(OxmlElement("w:cantSplit"))
        for ci in range(cols):
            cell = row.cells[ci]
            set_cell_margins(cell)
            if ci < len(cells):
                cell.text = ""
                p = cell.paragraphs[0]
                add_inline(p, cells[ci])
                p.paragraph_format.space_after = Pt(1)
                p.paragraph_format.line_spacing = 1.3
                for run in p.runs:
                    run.font.size = Pt(9)
                    set_east_asia(run, "宋体")
                    if ri == 0:
                        run.bold = True
                if ri == 0:
                    set_cell_shading(cell, "F1E6D3")
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(2)


def add_list(doc, node, ordered=False):
    for li in node.find_all("li", recursive=False):
        p = doc.add_paragraph(style="List Number" if ordered else "List Bullet")
        add_inline(p, li)
        p.paragraph_format.space_after = Pt(3)
        p.paragraph_format.line_spacing = 1.45
        for run in p.runs:
            run.font.size = Pt(10.5)
            set_east_asia(run, "宋体")


def build_docx(fragment_soup):
    doc = Document()
    sec = doc.sections[0]
    sec.page_width = Cm(21)
    sec.page_height = Cm(29.7)
    sec.top_margin = Cm(2.0)
    sec.bottom_margin = Cm(1.8)
    sec.left_margin = Cm(2.1)
    sec.right_margin = Cm(2.1)
    sec.different_first_page_header_footer = True

    styles = doc.styles
    normal = styles["Normal"]
    normal.font.name = "宋体"
    normal.font.size = Pt(10.5)
    normal.font.color.rgb = RGBColor(0x2A, 0x1D, 0x18)
    normal.paragraph_format.line_spacing = 1.55
    normal.paragraph_format.space_after = Pt(5)
    normal.element.rPr.rFonts.set(qn("w:eastAsia"), "宋体")

    for name, size, color in (("Heading 1", 16, WINE), ("Heading 2", 12.5, WINE_DARK)):
        st = styles[name]
        st.font.name = "黑体"
        st.font.size = Pt(size)
        st.font.bold = True
        st.font.color.rgb = RGBColor.from_string(color)
        st.element.rPr.rFonts.set(qn("w:eastAsia"), "黑体")
        st.paragraph_format.space_before = Pt(14 if name == "Heading 1" else 10)
        st.paragraph_format.space_after = Pt(7)
        st.paragraph_format.keep_with_next = True

    # 封面
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(20)
    p.add_run().add_picture(ICON_PATH, width=Cm(3.4))
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(18)
    run = p.add_run("酒途")
    run.font.name = "宋体"
    run.font.size = Pt(38)
    run.font.bold = True
    run.font.color.rgb = RGBColor.from_string(WINE)
    set_east_asia(run, "宋体")
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("红酒师自我养成计划")
    run.font.name = "宋体"
    run.font.size = Pt(18)
    run.font.color.rgb = RGBColor(0x5C, 0x1B, 0x31)
    set_east_asia(run, "宋体")
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(10)
    run = p.add_run("交付说明 · v1.0 · 2026-12-02")
    run.font.size = Pt(11)
    run.font.color.rgb = RGBColor(0x7C, 0x6A, 0x60)
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("Android APK · PWA · 手表模式 · 数据只存本机")
    run.font.size = Pt(9.5)
    run.font.color.rgb = RGBColor(0x7C, 0x6A, 0x60)
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(22)
    run = p.add_run("每天十分钟，把喜欢变成懂得。")
    run.font.name = "宋体"
    run.font.size = Pt(12)
    run.font.italic = True
    run.font.color.rgb = RGBColor.from_string(GOLD)
    set_east_asia(run, "宋体")
    doc.add_page_break()

    # 目录
    p = doc.add_paragraph()
    run = p.add_run("目录")
    run.font.name = "黑体"
    run.font.size = Pt(16)
    run.font.bold = True
    run.font.color.rgb = RGBColor.from_string(WINE)
    set_east_asia(run, "黑体")
    p.paragraph_format.space_after = Pt(8)
    intro = doc.add_paragraph()
    run = intro.add_run("建议先看「交付一览」与「验证记录」，再看「核心循环」与「成长规则」。")
    run.font.size = Pt(9.5)
    run.font.color.rgb = RGBColor(0x7C, 0x6A, 0x60)
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(12)
    run = p.add_run("验收结论：M0–M3 已完成；手机端闭环、离线 PWA、手表模式与 APK 打包均有实测证据。唯一未完成项是真实指环/手杖硬件验证，已在 README 与本文中显式标注。")
    run.font.size = Pt(9.5)
    run.font.color.rgb = RGBColor(0x2A, 0x1D, 0x18)
    doc.add_paragraph()
    doc.add_page_break()

    for child in fragment_soup.contents:
        if not isinstance(child, Tag):
            continue
        if child.name == "h2":
            doc.add_heading(child.get_text(strip=True), level=1)
        elif child.name == "h3":
            doc.add_heading(child.get_text(strip=True), level=2)
        elif child.name == "p":
            add_paragraph(doc, child)
        elif child.name == "table":
            add_table(doc, child)
        elif child.name in ("ul", "ol"):
            add_list(doc, child, ordered=(child.name == "ol"))
        elif child.name == "pre":
            add_code(doc, child)
        elif child.name == "blockquote":
            p = add_paragraph(doc, child)
            p.paragraph_format.left_indent = Cm(0.5)
            for run in p.runs:
                run.font.color.rgb = RGBColor(0x7C, 0x6A, 0x60)
        elif child.name == "hr":
            p = doc.add_paragraph()
            pPr = p._p.get_or_add_pPr()
            pbdr = OxmlElement("w:pBdr")
            bottom = OxmlElement("w:bottom")
            bottom.set(qn("w:val"), "single")
            bottom.set(qn("w:sz"), "4")
            bottom.set(qn("w:color"), LINE)
            pbdr.append(bottom)
            pPr.append(pbdr)

    header = sec.header.paragraphs[0]
    header.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    run = header.add_run("SOMMELIER PATH · 交付说明")
    run.font.size = Pt(8)
    run.font.color.rgb = RGBColor.from_string(GOLD)
    add_page_number(sec.footer.paragraphs[0])

    doc.core_properties.title = "酒途 · 红酒师自我养成计划 交付说明"
    doc.core_properties.author = "Hermes Agent"
    doc.core_properties.subject = "v1.0 交付说明"
    doc.save(DOCX_PATH)
    print("✓", DOCX_PATH)


def main():
    text = read_source()
    soup, toc = build_fragment(text)
    build_html(soup, figure_toc(toc))
    build_docx(soup)


if __name__ == "__main__":
    main()
