#!/usr/bin/env python3
"""Opens the real screens in Chrome at phone sizes and uses them like a person would.
   python3 tools/ui_test.py [folder for pictures]     needs: pip install playwright, and Chrome"""
import os, sys
from datetime import datetime, timezone, timedelta
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = (ROOT / 'app/src/main/assets/index.html').as_uri()
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else None
SL = timezone(timedelta(hours=5, minutes=30))
errors = []
# the sky and the 3D coach are looked at in pictures.py; here they would only make the clock slow
STILL = "document.addEventListener('DOMContentLoaded',()=>{});window.__still=1"
if OUT:
    OUT.mkdir(parents=True, exist_ok=True)


def phone(browser, when, w=393, h=851, dark=False, start=True):
    ctx = browser.new_context(viewport=dict(width=w, height=h), device_scale_factor=2, has_touch=True, is_mobile=True,
                              color_scheme='dark' if dark else 'light', timezone_id='America/New_York')  # wrong on purpose
    p = ctx.new_page()
    p.on('pageerror', lambda e: errors.append(f'{e}'))
    p.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    p.clock.install(time=when)
    if start:
        p.add_init_script("if(!localStorage.qawmah)localStorage.qawmah=JSON.stringify({v:1,start:'2026-12-28',days:{}})")
    p.add_init_script(STILL)
    p.goto(URL)
    p.clock.run_for(600)
    return p


def at(s):
    return datetime.strptime(s, '%Y-%m-%d %H:%M').replace(tzinfo=SL)


def shot(p, name, full=False):
    p.wait_for_timeout(260 if OUT else 0)
    if OUT:
        p.screenshot(path=str(OUT / f'{name}.png'), full_page=full)


def wide(p, where):
    """nothing may stick out sideways"""
    bad = p.evaluate("""()=>{const W=innerWidth,o=[];if(document.documentElement.scrollWidth>W)o.push('page '+document.documentElement.scrollWidth);
      for(const e of document.querySelectorAll('#screen *,#page *,#sheet *,#tabs *')){const r=e.getBoundingClientRect();if(!r.width||e.closest('svg,.burst,.liquid,.plate,.hero canvas,.stage'))continue;if(r.right>W+1||r.left<-1)o.push(e.className+' '+e.textContent.slice(0,30));}return o.slice(0,4)}""")
    assert not bad, (where, bad)


def do(p, name, x=None):
    top = '#sheet' if p.locator('#sheet').is_visible() else '#page' if p.locator('#page').is_visible() else 'body'
    p.locator(f'{top} [data-do="{name}"]' + (f'[data-x="{x}"]' if x is not None else '') + ':visible').first.click(timeout=5000)
    p.clock.run_for(300)


with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get('CHROME') or '/usr/bin/google-chrome', args=['--allow-file-access-from-files', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])

    # first start
    p = phone(b, at('2026-12-28 04:40'), start=False)
    shot(p, '00-welcome')
    do(p, 'begin')
    assert p.locator('#count').inner_text() == '18:00' or p.locator('#count').inner_text().startswith('17:5'), p.locator('#count').inner_text()

    # the printed ACJU times for 28 December, zone 1, although the phone's own time zone is New York
    do(p, 'tab', 'salah')
    body = p.locator('#screen').inner_text()
    for t in ('4:58 am', '6:21 am', '12:14 pm', '3:35 pm', '6:05 pm', '7:20 pm'):
        assert t in body, t
    # the engine: azan, then iqama, then the next prayer, then tomorrow
    r = p.evaluate("""()=>[times('2028-02-29').fajr,times('2027-01-01').dhuhr,iqama('fajr','2026-12-28'),Math.round(qibla()),hijri('2026-12-28'),nameOf('dhuhr','2027-01-01'),WORDS.length,alerts().length>300]""")
    assert r[2] == 298 + 20 and r[3] in (293, 294, 295) and r[4].startswith('18 Rajab 1448') and r[5] == 'Jumu’ah' and r[7], r
    p.context.close()
    for when, want in (('2026-12-28 05:10', 'Fajr iqama in'), ('2026-12-28 05:30', 'Luhr in'), ('2026-12-28 23:59', 'Fajr in'), ('2027-01-01 12:00', 'Jumu’ah in')):
        p = phone(b, at(when))
        assert p.locator('.hero .what').inner_text() == want, (when, p.locator('.hero .what').inner_text())
        p.context.close()

    # midnight: the day turns over by itself
    p = phone(b, at('2026-12-28 23:59'))
    p.clock.run_for(90000)
    assert '29 December' in p.locator('.hero').inner_text()
    p.context.close()

    # a whole day of use
    p = phone(b, at('2026-12-28 16:10'))
    shot(p, '01-today')
    for prayer, how in (('fajr', 'jamaah'), ('dhuhr', 'alone'), ('asr', 'jamaah')):
        do(p, 'logSalah', f'{prayer}|2026-12-28')
        if prayer == 'fajr':
            shot(p, '02-log')
        do(p, 'setSalah', f'{prayer}|2026-12-28|{how}')
    do(p, 'logSalah', 'isha|2026-12-28')
    assert p.locator('#sheet').is_hidden(), 'Isha cannot be logged before it starts'
    for _ in range(4):
        do(p, 'water', '1')
    do(p, 'sleep'); shot(p, '03-sleep'); do(p, 'saveSleep'); do(p, 'energy', '4')
    do(p, 'past'); shot(p, '04-today-full', True); wide(p, 'today')
    # a meal ticked on the timeline is the same meal on the Food screen
    do(p, 'block', 'bfast'); assert p.evaluate('day(today()).ate[0]') is True
    do(p, 'tab', 'salah'); shot(p, '05-salah', True); wide(p, 'salah')
    do(p, 'iqama', 'fajr'); shot(p, '06-iqama'); do(p, 'iqMode', 'fajr|f'); p.fill('#iqt', '05:20'); do(p, 'iqTime')
    assert 'Iqama 5:20 am' in p.locator('#screen').inner_text()
    do(p, 'open', 'qibla'); p.evaluate('for(let i=0;i<60;i++)heading(293.8,true)'); shot(p, '07-qibla')
    assert 'facing the qibla' in p.locator('#qmsg').inner_text()
    do(p, 'close')
    do(p, 'tab', 'body'); p.wait_for_timeout(2500); shot(p, '08-body', True); wide(p, 'body')
    do(p, 'open', 'how|pushup'); p.wait_for_timeout(700); shot(p, '09-how', True); wide(p, 'how')
    do(p, 'stepTo', '2'); do(p, 'turn', '1.45|.12'); do(p, 'teach', 'slow'); do(p, 'close')
    do(p, 'train'); p.wait_for_timeout(500); shot(p, '10-run')
    do(p, 'reps', '1'); do(p, 'startSet'); p.clock.run_for(3400); p.clock.run_for(3300 * 4); shot(p, '11-reps')
    p.clock.run_for(3300 * 6)
    assert p.evaluate("setsOf(today(),'pushup').join()") == '9', p.evaluate("setsOf(today(),'pushup').join()")
    shot(p, '12-rest'); p.clock.run_for(61000)
    assert p.locator('[data-do=startSet]').count() == 1, 'rest ends by itself'
    do(p, 'startSet'); p.clock.run_for(3400 + 3300 * 5); do(p, 'stopSet')
    assert p.evaluate("setsOf(today(),'pushup')[1]") in (4, 5)
    do(p, 'skip'); do(p, 'setDone'); do(p, 'nextEx'); do(p, 'nextEx'); do(p, 'nextEx')
    do(p, 'startSet'); p.clock.run_for(29500)
    assert p.evaluate("setsOf(today(),'plank')[0]") == 25
    do(p, 'skip'); do(p, 'nextEx'); do(p, 'nextEx'); p.wait_for_timeout(500); shot(p, '13-finished'); do(p, 'endRun')
    assert p.evaluate('day(today()).trained')
    do(p, 'bodyDay', '3'); do(p, 'open', 'workout|3'); do(p, 'editEx', '3|0'); do(p, 'exStep', '3|0|s|1'); do(p, 'shutDraw')
    do(p, 'addEx', '3'); shot(p, '14-add'); p.fill('#exn', 'Pull-up <b>'); do(p, 'exOwn', '3|')
    assert 'Pull-up <b>' in p.locator('#page').inner_text() and '4 × 15' in p.locator('#page').inner_text()
    do(p, 'close'); do(p, 'measure'); p.fill('#mw', '70.5'); do(p, 'saveMeasure')
    do(p, 'tab', 'food'); do(p, 'ate', '1'); do(p, 'extra', '6'); p.wait_for_timeout(800); shot(p, '15-food', True); wide(p, 'food')
    assert p.evaluate('proteinToday(today())+"/"+proteinGoal()') == '60/100'
    do(p, 'open', 'meal|3'); p.wait_for_timeout(700); shot(p, '16-meal', True); wide(p, 'meal'); do(p, 'editMeal', '3'); p.fill('#mt', 'Rice and fish'); do(p, 'saveMeal', '3')
    assert 'Rice and fish' in p.locator('#page').inner_text()
    do(p, 'close'); do(p, 'open', 'shop'); shot(p, '17-shop'); do(p, 'close')
    do(p, 'tab', 'today'); do(p, 'open', 'progress'); shot(p, '23-progress'); wide(p, 'progress'); do(p, 'close')
    do(p, 'open', 'schedule'); shot(p, '24-schedule'); do(p, 'editBlock', 'move'); shot(p, '25-block'); p.fill('#bm0', '15'); do(p, 'saveBlock', 'move')
    assert p.evaluate("blocks().find(b=>b.id==='move').start") == 381 + 15
    do(p, 'close'); do(p, 'open', 'settings'); shot(p, '26-settings', True); wide(p, 'settings')
    for z in ('02', '13', '01'):
        do(p, 'zone'); do(p, 'setZone', z)
    # study is still there, out of the way
    do(p, 'open', 'learn'); wide(p, 'learn'); do(p, 'cards', 'words'); do(p, 'flip', ''); do(p, 'grade', '1'); do(p, 'close')
    assert p.evaluate('Object.keys(S.srs).length') == 1
    # everything is still there after closing the app, and a saved copy brings it back
    copy = p.evaluate('JSON.stringify(S)')
    p.reload(); p.clock.run_for(600)
    assert p.evaluate('JSON.stringify(S)') == copy
    p.evaluate("t=>{localStorage.clear();S=FRESH();restored(t)}", copy)
    do(p, 'open', 'settings'); do(p, 'restore'); p.fill('#paste', copy); do(p, 'pasted')
    assert p.evaluate('S.days["2026-12-28"].salah.dhuhr') == 'alone'
    assert p.evaluate('goodTable(TIMETABLE)&&!goodTable({...TIMETABLE,zones:TIMETABLE.zones.slice(1)})')
    p.context.close()

    # the private copy in the person's account: two devices share it, and an empty one never wipes it
    fake = """window.__db=JSON.parse(localStorage.__db||'{}');window.__subs=[];window.__snap=()=>({docs:Object.entries(__db).map(([id,v])=>({id,data:()=>v})),metadata:{fromCache:false}});
      window.claude={use:async n=>n==='user'?{id:async()=>'u1'}:{collection:c=>{if(c!=='data/users/u1')throw 1;return {doc:id=>({set:async v=>{__db[id]=JSON.parse(JSON.stringify(v));localStorage.__db=JSON.stringify(__db);}}),onSnapshot:f=>{__subs.push(f);setTimeout(()=>f(__snap()),50);}}}}};"""
    ctx = b.new_context(viewport=dict(width=393, height=851)); ctx.add_init_script(fake); ctx.add_init_script(STILL); p = ctx.new_page(); p.clock.install(time=at('2026-12-28 16:10')); p.goto(URL); p.clock.run_for(500)
    do(p, 'begin'); do(p, 'water', '1'); p.clock.run_for(2000)
    assert p.evaluate("__db['d-2026-12-28'].data.water") == 1 and p.evaluate('!!__db.main.data.start') and p.evaluate('Sync.state') == 'saved'
    p.evaluate("localStorage.removeItem('qawmah');localStorage.removeItem('qawmah.at')"); p.reload(); p.clock.run_for(1500)
    assert p.evaluate('day(today()).water') == 1 and p.locator('#page').is_hidden(), 'a cleared browser gets everything back'
    p.evaluate("__db['d-2026-12-28']={at:Date.now()+5000,data:{water:7}};__subs.forEach(f=>f(__snap()))"); assert p.evaluate('day(today()).water') == 7, 'the other device is newer'
    ctx.close()

    # three months later, and other phones
    p = phone(b, at('2027-03-20 19:00')); assert 'Week 12 of 12' in p.locator('#screen').inner_text(); p.context.close()
    for w, h, dark in ((320, 640, False), (360, 740, True), (430, 932, True)):
        for when in ('2026-12-28 05:40', '2026-12-28 12:30', '2026-12-28 17:58', '2026-12-28 21:30'):
            p = phone(b, at(when), w, h, dark)
            for t in ('today', 'salah', 'body', 'food'):
                do(p, 'tab', t); wide(p, f'{w} {t}')
                if (w == 360 and when.endswith('17:58')) or (w == 320 and when.endswith('12:30') and t == 'today') or t == 'today' and w == 430:
                    shot(p, f'z-{w}-{when[-5:].replace(":", "")}-{t}')
            for g in ('settings', 'progress', 'schedule', 'qibla', 'how|squat', 'meal|1', 'learn'):
                p.evaluate("g=>open(...g.split('|'))", g); wide(p, f'{w} {g}')
            p.context.close()

    b.close()

assert not errors, errors[:5]
print('All screens work.')
