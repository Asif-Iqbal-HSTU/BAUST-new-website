#!/usr/bin/env python3
"""
Build the downloadable PDF of the undergraduate academic calendar from the same
data the website shows (database/data/site_pages/admission.academic-calendar.json,
key content.undergraduate_calendar), so the PDF and the page never disagree.

    python3 scripts/academic-calendar-pdf.py [path/to/chrome-or-chromium]

Writes public<undergraduate_calendar.pdf> (e.g.
public/images/admission/Academic-Calendar-Undergraduate-2026-Revised.pdf).
Needs a Chrome/Chromium binary (headless printing); without an argument it
looks for google-chrome/chromium on PATH and Playwright's headless shell.
"""
import glob
import html
import json
import os
import shutil
import subprocess
import sys
import tempfile
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'database/data/site_pages/admission.academic-calendar.json')

# Same colour per event type as the web page (resources/js/pages/Admission/AcademicCalendar.tsx).
TYPE_STYLE = {
    'start': ('#047857', '#ecfdf5'),
    'class': ('#334155', '#ffffff'),
    'midterm': ('#b45309', '#fffbeb'),
    'final': ('#c2410c', '#fff7ed'),
    'pl': ('#0369a1', '#f0f9ff'),
    'rib': ('#4338ca', '#eef2ff'),
    'result': ('#7e22ce', '#faf5ff'),
    'makeup': ('#0f766e', '#f0fdfa'),
    'break': ('#be123c', '#fff1f2'),
}


def find_chrome(arg):
    if arg:
        return arg
    for name in ('google-chrome', 'chromium', 'chromium-browser'):
        if shutil.which(name):
            return shutil.which(name)
    shells = sorted(glob.glob(os.path.expanduser('~/.cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell')))
    if shells:
        return shells[-1]
    sys.exit('No Chrome/Chromium found; pass its path as the first argument.')


def span(a, b):
    """'01 Feb – 07 Feb 2026', or both years when the week crosses into the next one."""
    a, b = date.fromisoformat(a), date.fromisoformat(b)
    first = a.strftime('%d %b') if a.year == b.year else a.strftime('%d %b %Y')
    return f'{first} – {b.strftime("%d %b %Y")}'


def esc(s):
    return html.escape(str(s))


def build_html(cal):
    font = lambda f: 'file://' + os.path.join(ROOT, 'public/fonts', f)
    logo = 'file://' + os.path.join(ROOT, 'public/images/logo.png')
    tables = []
    for n, sem in enumerate(cal['semesters']):
        rows_html = []
        for r in sem['rows']:
            fg, bg = TYPE_STYLE.get(r['type'], TYPE_STYLE['class'])
            label = 'Weeks' if '–' in r['week'] or '-' in r['week'] else 'Week'
            hol = ''.join(f'<div>{esc(h)}</div>' for h in r.get('holidays') or [])
            rows_html.append(
                f'<tr><td class="wk">{label} {esc(r["week"])}</td>'
                f'<td class="dt">{span(r["from"], r["to"])}</td>'
                f'<td class="ev" style="color:{fg};background:{bg};border-left:3px solid {fg}">{"<br>".join(esc(part) for part in r["event"].split(" · "))}</td>'
                f'<td class="hol">{hol}</td></tr>'
            )
        # Each semester starts on its own page.
        tables.append(
            f'<section class="{"next" if n else ""}"><h2>{esc(sem["name"])} Semester</h2><table>'
            '<thead><tr><th>Week</th><th>Duration</th><th>Semester events</th><th>Holidays &amp; other activities</th></tr></thead>'
            f'<tbody>{"".join(rows_html)}</tbody></table></section>'
        )
    legend = ''.join(
        f'<span class="lg"><i style="background:{TYPE_STYLE.get(l["type"], TYPE_STYLE["class"])[0]}"></i>{esc(l["label"])}</span>'
        for l in cal.get('legend', [])
    )
    notes = ''.join(f'<li>{esc(n)}</li>' for n in cal.get('notes', []))

    return f"""<!doctype html><html><head><meta charset="utf-8"><style>
@font-face {{ font-family: Poppins; src: url('{font('poppins-400-latin.woff2')}'); }}
@font-face {{ font-family: Instrument; src: url('{font('instrument-sans-400-700-latin.woff2')}'); font-weight: 400 700; }}
@page {{ size: A4; margin: 12mm 11mm 14mm; }}
* {{ box-sizing: border-box; }}
body {{ font-family: Instrument, Arial, sans-serif; color: #1e293b; font-size: 9pt; margin: 0; }}
header {{ display: flex; align-items: center; gap: 12px; padding: 12px 16px; border-radius: 12px;
  background: linear-gradient(135deg, #064e3b, #0f5132 55%, #065f46); color: #fff; margin-bottom: 10px; }}
header img {{ width: 46px; height: 46px; background: #fff; border-radius: 10px; padding: 3px; }}
header .uni {{ font-size: 8pt; letter-spacing: .08em; text-transform: uppercase; color: #a7f3d0; }}
header h1 {{ font-family: Poppins, sans-serif; font-size: 16pt; margin: 2px 0 0; font-weight: 700; }}
header .sub {{ font-size: 9pt; color: #d1fae5; }}
header .when {{ margin-left: auto; text-align: right; font-size: 8pt; color: #d1fae5; }}
table {{ width: 100%; border-collapse: separate; border-spacing: 0 2px; }}
thead th {{ text-align: left; font-size: 7pt; letter-spacing: .1em; text-transform: uppercase; color: #64748b; padding: 4px 6px; }}
td {{ padding: 3px 6px; vertical-align: middle; border-bottom: 1px solid #f1f5f9; }}
tr {{ page-break-inside: avoid; }}
h2 {{ background: #0f5132; color: #fff; font-family: Poppins, sans-serif; font-weight: 700; font-size: 10.5pt;
  border-radius: 8px; padding: 6px 12px; margin: 0 0 2px; }}
section.next {{ break-before: page; }}
td.wk {{ width: 13%; font-weight: 700; color: #0f5132; white-space: nowrap; }}
td.dt {{ width: 20%; font-size: 8pt; color: #475569; white-space: nowrap; }}
td.ev {{ width: 39%; font-weight: 700; border-radius: 4px; }}
td.hol {{ width: 28%; font-size: 8pt; color: #9f1239; }}
td.hol div + div {{ margin-top: 2px; }}
.legend {{ margin: 10px 0 6px; display: flex; flex-wrap: wrap; gap: 6px 14px; font-size: 7.5pt; color: #475569; }}
.lg i {{ display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin-right: 4px; vertical-align: middle; }}
.foot {{ display: flex; gap: 20px; justify-content: space-between; align-items: flex-end; margin-top: 8px; page-break-inside: avoid; }}
.foot ol {{ margin: 0; padding-left: 16px; font-size: 8pt; color: #334155; }}
.foot ol li {{ margin: 1px 0; }}
.sign {{ text-align: right; font-size: 8.5pt; color: #334155; white-space: nowrap; }}
.sign b {{ display: block; font-size: 9pt; color: #0f172a; }}
</style></head><body>
<header>
  <img src="{logo}" alt="">
  <div>
    <div class="uni">Bangladesh Army University of Science and Technology (BAUST), Saidpur</div>
    <h1>{esc(cal['title'])}</h1>
    <div class="sub">{esc(cal['subtitle'])}</div>
  </div>
  <div class="when">Approved<br><b>{esc(cal.get('approved_date', ''))}</b></div>
</header>
{''.join(tables)}
<div class="legend">{legend}</div>
<div class="foot">
  <ol>{notes}</ol>
  <div class="sign"><b>{esc(cal.get('approved_by', ''))}</b>{esc(cal.get('approved_role', ''))}<br>{esc(cal.get('approved_date', ''))}</div>
</div>
</body></html>"""


def main():
    chrome = find_chrome(sys.argv[1] if len(sys.argv) > 1 else None)
    cal = json.load(open(DATA, encoding='utf-8'))['content']['undergraduate_calendar']
    out = os.path.join(ROOT, 'public', cal['pdf'].lstrip('/'))
    with tempfile.TemporaryDirectory() as tmp:
        page = os.path.join(tmp, 'calendar.html')
        with open(page, 'w', encoding='utf-8') as f:
            f.write(build_html(cal))
        subprocess.run([chrome, '--headless', '--no-sandbox', '--disable-gpu', '--allow-file-access-from-files',
                        '--no-pdf-header-footer', f'--print-to-pdf={out}', 'file://' + page],
                       check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print(out)


if __name__ == '__main__':
    main()
