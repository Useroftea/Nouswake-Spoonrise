#!/usr/bin/env python3
"""Packs the screens into one web page: python3 tools/web.py out.html
It is for trying the app in a browser. Alerts and the compass need the Android app."""
import base64, re, sys
from pathlib import Path

A = Path(__file__).resolve().parents[1] / 'app/src/main/assets'
page = (A / 'index.html').read_text()
css = re.sub(r'url\((fonts/[\w-]+\.woff2)\)', lambda m: 'url(data:font/woff2;base64,' + base64.b64encode((A / m[1]).read_bytes()).decode() + ')', (A / 'style.css').read_text())
page = page.replace('<link rel="stylesheet" href="style.css">', '<style>' + css + '</style>')
page = re.sub(r'<script src="([\w.]+)"></script>', lambda m: '<script>' + (A / m[1]).read_text().replace('</script', '<\\/script') + '</script>', page)
Path(sys.argv[1]).write_text(page)
