#!/usr/bin/env python3
"""Pictures of the real screens, sky and 3D coach included: python3 tools/pictures.py folder"""
import os, sys
from datetime import datetime, timezone, timedelta
from pathlib import Path
from playwright.sync_api import sync_playwright

URL = (Path(__file__).resolve().parents[1] / 'app/src/main/assets/index.html').as_uri()
OUT = Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
SL = timezone(timedelta(hours=5, minutes=30))
DAY = """{v:1,start:'2026-12-14',theme:THEME,days:{'2026-12-28':{salah:{fajr:'jamaah',dhuhr:'alone'},ate:{0:true,1:true},water:4,bed:'21:45',up:'04:50',energy:4},'2026-12-27':{salah:{fajr:'jamaah',dhuhr:'jamaah',asr:'alone',maghrib:'jamaah',isha:'late'},ate:{0:1,1:1,2:1,3:1},walked:true,weight:70.4},'2026-12-20':{weight:71.2,salah:{fajr:'missed',dhuhr:'alone'}},'2026-12-14':{weight:72}}}"""


def page(b, when, w=393, h=851, theme='auto', data=True):
    t = int(datetime.strptime(when, '%Y-%m-%d %H:%M').replace(tzinfo=SL).timestamp() * 1000)
    c = b.new_context(viewport=dict(width=w, height=h), device_scale_factor=2, has_touch=True, is_mobile=True)
    c.add_init_script(f"{{const D=Date.now(),R=Date.now.bind(Date),o={t}-D;Date.now=()=>R()+o;}}" + (f"if(!localStorage.qawmah)localStorage.qawmah=JSON.stringify({DAY.replace('THEME', repr(theme))})" if data else ''))
    p = c.new_page(); p.on('pageerror', lambda e: print('ERROR', e)); p.goto(URL); return p


def shot(p, n, wait=1500, full=False):
    p.wait_for_timeout(wait); p.screenshot(path=str(OUT / f'{n}.png'), full_page=full)


only = sys.argv[2:]
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get('CHROME') or '/usr/bin/google-chrome', args=['--allow-file-access-from-files', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    p = page(b, '2026-12-28 04:40', data=False); shot(p, '0-welcome', 4500); p.context.close()
    p = page(b, '2026-12-28 16:12'); shot(p, '1-today', 3500); shot(p, '1-today-all', 300, True)
    for n, js in (('2-salah', "ACT.tab('salah')"), ('3-body', "ACT.tab('body')"), ('5-how', "ACT.open('how|squat')"), ('6-run', "ACT.close();ACT.train(today())"), ('7-reps', "ACT.startSet('8')"), ('9-food', "ACT.close();ACT.tab('food')"), ('10-meal', "ACT.open('meal|3')"), ('11-settings', "ACT.close();ACT.open('settings')"), ('12-progress', "ACT.open('progress')"), ('13-log', "ACT.close();ACT.logSalah('asr|2026-12-28')")):
        p.evaluate(js); shot(p, n, 9500 if n == '7-reps' else 3500 if n in ('3-body', '5-how') else 1800)
        if n in ('2-salah', '3-body', '9-food'): shot(p, n + '-all', 200, True)
    p.context.close()
    for i, (when, w, h, th) in enumerate((('2026-12-28 05:40', 393, 851, 'auto'), ('2026-12-28 12:05', 320, 640, 'auto'), ('2026-12-28 18:12', 430, 932, 'auto'), ('2026-12-28 21:30', 360, 740, 'auto'), ('2026-12-28 10:30', 393, 851, 'light'))):
        p = page(b, when, w, h, th); shot(p, f'20-{i}', 3500)
        if th == 'light' or w == 320:
            for t in ('salah', 'body', 'food'): p.evaluate(f"ACT.tab('{t}')"); shot(p, f'20-{i}-{t}', 2500)
            p.evaluate("ACT.train(today())"); shot(p, f'20-{i}-run', 1800)
        p.context.close()
    b.close()
