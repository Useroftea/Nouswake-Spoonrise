#!/usr/bin/env python3
"""Packs the screens for the web: python3 tools/web.py folder
Writes index.html and three.min.js (the 3D library, loaded when it is needed). Alerts and the compass need the Android app."""
import base64, re, sys
from pathlib import Path

A = Path(__file__).resolve().parents[1] / 'app/src/main/assets'
page = (A / 'index.html').read_text()
css = re.sub(r'url\((fonts/[\w-]+\.woff2)\)', lambda m: 'url(data:font/woff2;base64,' + base64.b64encode((A / m[1]).read_bytes()).decode() + ')', (A / 'style.css').read_text())
page = page.replace('<link rel="stylesheet" href="style.css">', '<style>' + css + '</style>')
page = re.sub(r'<script src="([\w.]+)"></script>', lambda m: '<script>' + (A / m[1]).read_text().replace('</script', '<\\/script') + '</script>', page)
page = page.replace('<title>Qawmah</title>', '<title>Qawmah</title>\n<meta name="claude:search" content="A daily habit and health tracker for Muslims in Sri Lanka. It counts down to the next azan and iqama from ACJU prayer times, and tracks salah, meals, home workouts, water and sleep on one daily timeline. A moving 3D coach teaches each exercise and counts repetitions, and the sky at the top follows the real time of day.">')
out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
(out / 'index.html').write_text(page)
(out / 'three.min.js').write_bytes((A / 'three.min.js').read_bytes())
