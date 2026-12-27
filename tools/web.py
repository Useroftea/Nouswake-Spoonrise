#!/usr/bin/env python3
"""Packs the screens for the web: python3 tools/web.py folder
Writes one index.html. Alerts and the compass need the Android app."""
import base64, re, sys
from pathlib import Path

A = Path(__file__).resolve().parents[1] / 'app/src/main/assets'
page = (A / 'index.html').read_text()
css = re.sub(r'url\((fonts/[\w-]+\.woff2)\)', lambda m: 'url(data:font/woff2;base64,' + base64.b64encode((A / m[1]).read_bytes()).decode() + ')', (A / 'style.css').read_text())
page = page.replace('<link rel="stylesheet" href="style.css">', '<style>' + css + '</style>')
page = re.sub(r'<script src="([\w.]+)"></script>', lambda m: '<script>' + (A / m[1]).read_text().replace('</script', '<\\/script') + '</script>', page)
page = page.replace('<title>Spoonrise</title>', '<title>Spoonrise</title>\n<meta name="claude:search" content="A food diary and meal planner for every country. It holds more than 700 dishes from over 200 places and thousands of single foods, lets people mix their own meals and see the plate and nutrition change, follows diets and allergies, and keeps meal, water, sleep and optional prayer times on the local time of any city.">')
out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
(out / 'index.html').write_text(page)
