#!/usr/bin/env python3
"""Pictures of the real screens, moving sky included: python3 tools/pictures.py folder"""
import json, os, sys
from datetime import datetime
from zoneinfo import ZoneInfo
from pathlib import Path
from playwright.sync_api import sync_playwright

URL = (Path(__file__).resolve().parents[1] / 'app/src/main/assets/index.html').as_uri()
OUT = Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
SETUP = """cfg=>{S=FRESH();S.start='2027-03-01';S.h24=!!cfg.h24;S.place=placeFrom(cfg.cc,Math.max(0,CITIES[cfg.cc].findIndex(c=>c[0]===cfg.city)));S.theme=cfg.theme||'auto';S.pray.on=!!cfg.pray;S.style=cfg.style||'all';
  const put=(d,m,k,q=1)=>{const t=thing(k),e=edit(addDays(today(),d));(e.log=e.log||[]).push({key:k,n:t.n,f:t.f,x:t.x,q,s:m});};
  const own=DISHES.filter(d=>d.cc===cfg.cc&&allowed(d.x)),any=DISHES.filter(d=>allowed(d.x));for(let i=1;i<7;i++){for(const [j,m] of ['b','l','d'].entries())put(-i,m,(any[(i*131+j*57)%any.length]).key);edit(addDays(today(),-i)).water=4+i%4;edit(addDays(today(),-i)).bed='23:00';edit(addDays(today(),-i)).up='06:'+(10+i*5);}
  put(0,'b',(own.find(d=>/b/.test(d.slots))||own[0]).key);put(0,'b','i:banana');put(0,'l',(own.find(d=>/m/.test(d.slots))||own[0]).key);edit().water=5;edit().bed='22:50';edit().up='06:20';
  S.mixes.push({id:'x1',n:'Sunday grain bowl',f:'b',serves:1,x:[['quinoa',160],['chickpea',90],['avocado',60],['tomato',70],['spinach',60],['greensauce',25]]});save();page=null;draw(false);}"""


def phone(b, when, cfg=None, w=393, h=851):
    tz = cfg.get('tz', 'Europe/London') if cfg else 'Asia/Colombo'
    t = int(datetime.strptime(when, '%Y-%m-%d %H:%M').replace(tzinfo=ZoneInfo(tz)).timestamp() * 1000)
    c = b.new_context(viewport=dict(width=w, height=h), device_scale_factor=2, has_touch=True, is_mobile=True, timezone_id=tz)
    c.add_init_script(f"{{const D=Date.now(),R=Date.now.bind(Date),o={t}-D;Date.now=()=>R()+o;}}")
    p = c.new_page(); p.on('pageerror', lambda e: print('ERROR', e)); p.goto(URL)
    if cfg: p.evaluate(SETUP, cfg)
    return p


def shot(p, n, wait=1500, full=False):
    p.wait_for_timeout(wait); p.screenshot(path=str(OUT / f'{n}.png'), full_page=full)


with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get('CHROME') or '/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    p = phone(b, '2027-03-08 09:40'); shot(p, '00-welcome', 4500)
    p.evaluate("ACT.step('1')"); shot(p, '01-diet', 900); p.evaluate("ACT.step('2')"); shot(p, '02-times', 900); p.context.close()
    p = phone(b, '2027-03-08 16:12', dict(cc='LK', city='Colombo', tz='Asia/Colombo', pray=1, style='halal')); shot(p, '10-today', 3500); shot(p, '10-today-all', 300, True)
    for n, js in (('11-food', "ACT.tab('food')"), ('12-world', "ACT.tab('world')"), ('13-dish', "ACT.open('thing|d:LK:Kottu roti')"), ('14-find', "ACT.close();ACT.find();find='prawn';draw()"), ('15-mix', "ACT.tab('mix')"), ('16-mixing', "S.draft={n:'',f:'r',serves:2,x:[['couscous',320],['salmon',200],['beet',120],['kale',110],['orange',90],['pistachio',25],['feta',40]]};draw(false)"), ('17-pick', "ACT.addIng()"), ('18-fill', "ACT.close();ACT.fillMeal('d|'+today())"), ('19-prayer', "ACT.close();ACT.open('prayer')"), ('20-settings', "ACT.close();ACT.open('settings')"), ('21-progress', "ACT.close();ACT.open('progress')"), ('22-country', "ACT.close();ACT.open('country|ET')"), ('23-diet', "ACT.close();ACT.open('diet')")):
        p.evaluate(js); shot(p, n, 1300)
        if n in ('11-food', '12-world'): shot(p, n + '-all', 500, True)
    p.context.close()
    for i, (when, w, h, cfg) in enumerate((('2027-03-08 07:05', 393, 851, dict(cc='BR', city='São Paulo', tz='America/Sao_Paulo')), ('2027-03-08 12:05', 320, 640, dict(cc='NG', city='Lagos', tz='Africa/Lagos')), ('2027-03-08 18:25', 430, 932, dict(cc='JP', city='Tokyo', tz='Asia/Tokyo', h24=1)), ('2027-03-08 21:30', 360, 740, dict(cc='FR', city='Paris', tz='Europe/Paris', h24=1)))):
        p = phone(b, when, cfg, w, h); shot(p, f'30-{i}', 3300)
        for t in ('food', 'world', 'mix'): p.evaluate(f"ACT.tab('{t}')"); shot(p, f'30-{i}-{t}', 900)
        p.context.close()
    b.close()
