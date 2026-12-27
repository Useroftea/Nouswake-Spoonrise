#!/usr/bin/env python3
"""Reads ACJU's prayer timetables and writes data/timetable.json and assets/times.js.

  python3 tools/timetable.py            download the PDFs from acju.lk and rebuild
  python3 tools/timetable.py --check    only check the files already here

The PDFs give one row per day: Fajr, sunrise, Luhr, Asr (Shafi'i), Asr (Hanafi), Maghrib, Isha.
Times are kept as minutes after midnight. A day of the year has the same times every year,
so 366 rows per zone are enough. Nothing is written unless every check passes.
Needs pdftotext (poppler-utils)."""
import json, re, subprocess, sys, tempfile, urllib.request
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PAGE = 'https://www.acju.lk/prayer-times/'
MONTH_DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
# id, name, districts, latitude, longitude (the main town; used for the qibla)
ZONES = [
    ('01', 'Colombo', 'Colombo, Gampaha, Kalutara', 6.927, 79.861),
    ('02', 'Jaffna', 'Jaffna, Nallur', 9.661, 80.025),
    ('03', 'Vavuniya', 'Mullaitivu, Kilinochchi, Vavuniya', 8.751, 80.497),
    ('04', 'Mannar', 'Mannar, Puttalam', 8.977, 79.904),
    ('05', 'Anuradhapura', 'Anuradhapura, Polonnaruwa', 8.311, 80.403),
    ('06', 'Kurunegala', 'Kurunegala', 7.486, 80.365),
    ('07', 'Kandy', 'Kandy, Matale, Nuwara Eliya', 7.291, 80.634),
    ('08', 'Batticaloa', 'Batticaloa, Ampara', 7.717, 81.700),
    ('09', 'Trincomalee', 'Trincomalee', 8.571, 81.234),
    ('10', 'Badulla', 'Badulla, Monaragala, Padiyatalawa, Dehiaththakandiya', 6.989, 81.056),
    ('11', 'Ratnapura', 'Ratnapura, Kegalle', 6.683, 80.399),
    ('12', 'Galle', 'Galle, Matara', 6.054, 80.221),
    ('13', 'Hambantota', 'Hambantota', 6.124, 81.119),
]


def get(url):
    request = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Spoonrise timetable check)'})
    with urllib.request.urlopen(request, timeout=60) as answer:
        return answer.read()


def minutes(hour, minute, half):
    return (int(hour) % 12 + (12 if half == 'P' else 0)) * 60 + int(minute)


def read_pdf(data):
    with tempfile.NamedTemporaryFile(suffix='.pdf') as f:
        f.write(data)
        f.flush()
        text = subprocess.run(['pdftotext', '-layout', f.name, '-'], capture_output=True, text=True, check=True).stdout
    rows = []
    for line in text.splitlines():
        times = re.findall(r'(\d{1,2}):(\d\d)\s*([AP])\s*M', line)
        if len(times) == 7:
            rows.append([minutes(*t) for t in times])
    return rows


def download():
    page = get(PAGE).decode('utf-8', 'replace')
    links = {}
    for url in re.findall(r'https?://[^\s"\'<>]+?\.pdf', page):
        name = url.rsplit('/', 1)[-1]
        # "01.-Colombo-12.pdf" or "03.-…_12_001.pdf"; the Ramadan tables are something else
        m = re.match(r'(\d\d)\.-', name)
        n = re.search(r'_(\d\d)_\d{3}\.pdf$', name) or re.search(r'-(\d{1,2})\.pdf$', name)
        if m and n and 'ramad' not in name.lower() and 1 <= int(n[1]) <= 12:
            links[m[1], int(n[1])] = url
    missing = [f'{z[1]}, month {m}' for z in ZONES for m in range(1, 13) if (z[0], m) not in links]
    if missing:
        sys.exit('ACJU page has no table for: ' + '; '.join(missing[:20]))
    zones = []
    for id_, name, districts, lat, lon in ZONES:
        days = []
        for month, length in enumerate(MONTH_DAYS, 1):
            rows = read_pdf(get(links[id_, month]))
            if len(rows) != length:
                sys.exit(f'{name}, month {month}: {len(rows)} rows, expected {length}')
            days += rows
        zones.append(dict(id=id_, name=name, districts=districts, lat=lat, lon=lon, days=days))
    return zones


def check(zones):
    problems = []
    if [z['id'] for z in zones] != [z[0] for z in ZONES]:
        problems.append('zones are missing')
    for z in zones:
        if len(z['days']) != 366:
            problems.append(f"{z['name']}: {len(z['days'])} days")
        for i, row in enumerate(z['days']):
            if len(row) != 7 or row != sorted(row) or not (230 < row[0] < 330 and 1130 < row[6] < 1210):
                problems.append(f"{z['name']}, day {i + 1}: {row}")
        for i, (a, b) in enumerate(zip(z['days'], z['days'][1:])):
            if any(abs(x - y) > 3 for x, y in zip(a, b)):
                problems.append(f"{z['name']}, day {i + 1}: jumps from {a} to {b}")
    return problems


def write(zones, checked):
    text = json.dumps(dict(checked=checked, source=PAGE, zones=zones), separators=(',', ':'), ensure_ascii=False)
    (ROOT / 'data').mkdir(exist_ok=True)
    (ROOT / 'data/timetable.json').write_text(text + '\n')
    (ROOT / 'app/src/main/assets/times.js').write_text('/* made by tools/timetable.py from the ACJU timetables */\nconst TIMETABLE=' + text + ';\n')


if __name__ == '__main__':
    path = ROOT / 'data/timetable.json'
    old = json.loads(path.read_text()) if path.exists() else {'zones': []}
    zones = old['zones'] if '--check' in sys.argv else download()
    problems = check(zones)
    if problems:
        sys.exit('\n'.join(problems[:20]))
    if zones != old['zones']:
        write(zones, date.today().isoformat())
        print('The timetable changed and was rebuilt.')
    else:
        print('All 13 zones are complete and up to date.')
