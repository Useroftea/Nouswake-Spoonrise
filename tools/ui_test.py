#!/usr/bin/env python3
"""Opens the real screens in Chrome at phone sizes and uses them like a person would.
   python3 tools/ui_test.py     needs: pip install playwright, and Chrome"""
import json, os
from datetime import datetime
from zoneinfo import ZoneInfo
from pathlib import Path
from playwright.sync_api import sync_playwright

URL = (Path(__file__).resolve().parents[1] / 'app/src/main/assets/index.html').as_uri()
errors = []
WIDE = """()=>{const W=innerWidth,o=[];if(document.documentElement.scrollWidth>W)o.push('page '+document.documentElement.scrollWidth);
  for(const e of document.querySelectorAll('#screen *,#page *,#sheet *,#tabs *')){const r=e.getBoundingClientRect();if(!r.width||e.closest('svg,.burst,.liquid,.plate,.hero canvas')||e.closest('.scroll')&&!e.matches('.scroll'))continue;if(r.right>W+1||r.left<-1)o.push(e.className+' '+e.textContent.slice(0,30));}return o.slice(0,4)}"""


def at(s, tz='Asia/Colombo'):
    return datetime.strptime(s, '%Y-%m-%d %H:%M').replace(tzinfo=ZoneInfo(tz))


def phone(b, when, state=None, w=393, h=851, tz='Asia/Colombo', extra=''):
    c = b.new_context(viewport=dict(width=w, height=h), has_touch=True, is_mobile=True, timezone_id=tz, locale='en-US')
    p = c.new_page()
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    p.clock.install(time=when)
    p.add_init_script('window.__still=1;' + extra + (f'if(!localStorage.qawmah)localStorage.qawmah=JSON.stringify({json.dumps(state)});' if state else ''))
    p.goto(URL); p.clock.run_for(600)
    return p


def wide(p, where):
    bad = p.evaluate(WIDE); assert not bad, (where, bad)


def do(p, name, x=None):
    top = '#sheet' if p.locator('#sheet').is_visible() else '#page' if p.locator('#page').is_visible() else 'body'
    p.locator(f'{top} [data-do="{name}"]' + (f'[data-x="{x}"]' if x is not None else '') + ':visible').first.click(timeout=5000)
    p.clock.run_for(300)


def home(cc='LK', city='Colombo', **k):
    return dict(v=2, start='2026-12-20', place=None, _cc=cc, **k)


def live(b, when, cc, city, tz, w=393, h=851, **k):
    p = phone(b, at(when, tz), None, w, h, tz)
    p.evaluate("([cc,city,k])=>{Object.assign(S,k);S.start='2026-12-20';S.place=placeFrom(cc,Math.max(0,CITIES[cc].findIndex(c=>c[0]===city)));if(cc==='LK')S.pray.zone=nearZone(S.place);page=null;save();lastKey=foodDay=prayDay=today();draw(false)}", [cc, city, k])
    return p


with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get('CHROME') or '/usr/bin/google-chrome', args=['--allow-file-access-from-files'])

    # first start: the place is guessed, everything can be changed
    p = phone(b, at('2026-12-28 09:00', 'America/New_York'), tz='America/New_York'); wide(p, 'welcome')
    assert p.locator('#wc').input_value() == 'US' and p.evaluate("$('#wt').selectedOptions[0].text") == 'New York'
    p.select_option('#wc', 'BR'); assert 'São Paulo' in p.locator('#wt').inner_text() or 'Sao Paulo' in p.locator('#wt').inner_text()
    p.select_option('#wc', 'ES'); do(p, 'step', '1'); wide(p, 'diet step')
    do(p, 'style', 'veg'); do(p, 'no', 'n'); do(p, 'no', 'm'); assert p.evaluate('S.no.join()') == 'n', 'already left out by vegetarian'
    do(p, 'step', '2'); assert p.locator('[data-meal=d]').input_value() == '21:00', 'Spain eats late'
    p.fill('[data-meal=b]', '08:15'); do(p, 'numbers'); do(p, 'numbers'); do(p, 'begin'); wide(p, 'today first')
    assert p.evaluate('[mealBy("b").at,S.place.tz,S.pray.on].join()') == '08:15,Europe/Madrid,false' and p.locator('.pray5').count() == 0
    assert 'Are you travelling?' in p.locator('#screen').inner_text(); do(p, 'stay')
    assert p.locator('.hero').inner_text().count('28 December') == 1 and '3:00' not in p.locator('.hero .what').inner_text()
    p.context.close()

    # a whole day of use
    p = live(b, '2026-12-28 12:10', 'LK', 'Colombo', 'Asia/Colombo')
    assert p.locator('.hero .what').inner_text() == 'Lunch in' and p.locator('#count').inner_text() in ('20:00', '19:59')
    do(p, 'another'); do(p, 'eatIdea'); assert p.evaluate('dayLog(today()).length+dayLog(today())[0].s') == '1l'
    assert p.locator('.hero .what').inner_text() == 'Snack in', 'lunch is done'
    for _ in range(3): do(p, 'water', '1')
    do(p, 'sleep'); do(p, 'saveSleep'); assert p.evaluate('sleepHours(day(today()))') == 8
    do(p, 'fillMeal', 'd|2026-12-28'); wide(p, 'fill'); p.fill('#find2', 'kottu'); p.clock.run_for(400)
    do(p, 'open', 'thing|d:LK:Kottu roti'); wide(p, 'dish'); do(p, 'amount', '|1'); assert p.locator('#amt').inner_text() == '1¼' or p.locator('#amt').inner_text() == '1.25'
    p.fill('#gram', '186'); assert p.locator('#amt').inner_text() == '½' and '373 kcal' in p.locator('#nuts').inner_text() or '374 kcal' in p.locator('#nuts').inner_text()
    do(p, 'pickMeal', 'd'); do(p, 'add'); assert p.evaluate("eaten('d').map(x=>x.n+x.q).join()") == 'Kottu roti0.5'
    assert p.locator('#page').is_hidden()
    # the sums are right
    r = p.evaluate("()=>{const d=DISH.get('d:LK:Kottu roti'),v=[0,0,0,0,0];for(const [i,g] of d.x)ING.get(i).v.forEach((n,k)=>v[k]+=n*g/100);const w=valOf(d.x);return v.every((n,k)=>Math.abs(n-w[k])<.001)}"); assert r
    do(p, 'tab', 'food'); wide(p, 'food'); do(p, 'editItem'); do(p, 'itemQ'); do(p, 'shutDraw'); do(p, 'editItem'); do(p, 'itemDel')
    assert p.evaluate('dayLog(today()).length') == 1
    do(p, 'eatOn'); do(p, 'foodDay', '2026-12-29'); do(p, 'eatOn'); assert p.evaluate("dayLog('2026-12-29').length") == 1, 'tomorrow can be planned'
    do(p, 'tab', 'world'); wide(p, 'world')
    for q, want in (('brinjal', 'Aubergine'), ('cheddar', 'Cheese, cheddar'), ('jollof', 'Nigeria'), ('SÃO', ''), ('zzzz', 'Nothing called')):
        p.fill('#find', q); p.clock.run_for(400); assert want in p.locator('#hits').inner_text(), q; wide(p, q)
    do(p, 'label'); p.fill('#ln', 'My bar <b>'); p.fill('#lg', '40'); p.fill('#l0', '180'); p.fill('#l1', '6'); do(p, 'saveLabel')
    assert 'My bar <b>' in p.locator('#page').inner_text(); do(p, 'add')
    p.fill('#find', ''); p.clock.run_for(400); do(p, 'region', 'Africa'); do(p, 'open', 'country|ET'); wide(p, 'country'); do(p, 'quick'); do(p, 'close')
    # diets hide what they should
    bad = p.evaluate("""()=>{const o=[];for(const [st,re] of [['vegan',/\\b(k|m)/]]){}
      S.style='vegan';for(const d of DISHES)if(allowed(d.x)&&d.x.some(([i])=>i!=='broth'&&/chicken|beef|lamb|pork|fish|egg$|milk$|cheese|butter$|yoghurt|honey|ghee|cream|shrimp/.test(i)&&!/cocomilk|soymilk|pbutter/.test(i)))o.push(d.n);
      S.style='halal';for(const d of DISHES)if(allowed(d.x)&&d.x.some(([i])=>/pork|bacon|^ham$|sausagep/.test(i)))o.push(d.n);
      S.style='all';S.no=['d'];for(const d of DISHES)if(allowed(d.x)&&d.x.some(([i])=>/^(milk|yoghurt|kefir|labneh|cheese|freshch|feta|paneer|mozz|cream|butter|ghee|condmilk|custard|icecream|creamsauce)$/.test(i)))o.push(d.n);
      S.no=['g'];for(const d of DISHES)if(allowed(d.x)&&d.x.some(([i])=>/^(bread|wwbread|rye|baguette|pita|naan|roti|bun|pastry|wrapper|pancake|noodle|pasta|couscous|bulgur|barley|cake|cookie|flour|soysauce|tortillaw|friedfish|friedch)$/.test(i)))o.push(d.n+' g');
      S.no=[];return o}"""); assert not bad, bad[:8]
    # a mixture
    do(p, 'tab', 'mix'); wide(p, 'mix empty'); do(p, 'addIng'); wide(p, 'pick'); do(p, 'putIng', 'quinoa'); do(p, 'ingGroup', 'V'); do(p, 'putIng', 'tomato'); p.fill('#find3', 'cheddar'); p.clock.run_for(400); do(p, 'putIng', 'u:Cheese, cheddar'); do(p, 'close')
    assert p.evaluate('S.draft.x.length') == 3; wide(p, 'mix'); do(p, 'ing', '0|1'); do(p, 'editIng', '1'); p.fill('#ig', '200'); do(p, 'saveIng'); do(p, 'form', 'b'); do(p, 'serves')
    assert p.evaluate('S.draft.x[1][1]') == 200
    do(p, 'saveMix'); p.fill('#mn', 'Night bowl'); do(p, 'saveMix2'); do(p, 'eatMix'); assert p.evaluate("dayLog(today()).slice(-1)[0].n+S.mixes[0].n") == 'Night bowlNight bowl'
    for _ in range(12): do(p, 'surprise'); wide(p, 'surprise'); assert p.evaluate('S.draft.x.length>=4&&valOf(S.draft.x)[0]>150')
    do(p, 'open', 'thing|m:' + p.evaluate('S.mixes[0].id')); do(p, 'remix'); assert p.evaluate('S.draft.n') == 'Night bowl'
    do(p, 'tab', 'today'); do(p, 'open', 'progress'); wide(p, 'progress'); do(p, 'close'); do(p, 'open', 'settings'); wide(p, 'settings')
    do(p, 'set', 'h24|true'); do(p, 'set', 'unit|oz'); do(p, 'set', 'energy|kJ')
    for _ in range(12): p.evaluate("ACT.goal('k|-1')")
    assert p.evaluate('S.goals.k') == 1500, 'the energy goal stops at a sensible floor'
    do(p, 'open', 'times'); do(p, 'editMeal'); p.fill('#en', 'Suhoor'); p.fill('#et', '04:10'); do(p, 'saveMeal'); do(p, 'editBlock'); p.fill('#bn', 'Walk'); do(p, 'saveBlock'); wide(p, 'times'); do(p, 'close')
    do(p, 'open', 'about'); wide(p, 'about'); p.evaluate("ACT.back('settings')"); do(p, 'close'); wide(p, 'today with five meals')
    assert '04:10' in p.locator('.hero').inner_text() and p.evaluate('page') is None
    # a new place
    do(p, 'open', 'place'); p.select_option('#wc', 'JP'); do(p, 'savePlace'); assert p.evaluate('S.place.tz+toHM(nowMin())').startswith('Asia/Tokyo1'); wide(p, 'japan')
    p.evaluate("newVersion('{\"code\":999,\"name\":\"9.0\",\"note\":\"<i>x\"}',true)"); assert '9.0 is ready' in p.locator('#screen').inner_text(); wide(p, 'update')
    p.evaluate("newVersion('{\"code\":1,\"name\":\"1.0\"}',true)"); assert '9.0' not in p.locator('#screen').inner_text() or p.evaluate('newer===null')
    # everything is still there after closing the app, and a saved copy brings it back
    copy = p.evaluate('JSON.stringify(S)'); p.reload(); p.clock.run_for(600); assert p.evaluate('JSON.stringify(S)') == copy
    p.evaluate("t=>{localStorage.clear();S=FRESH();restored(t)}", copy); assert p.evaluate('S.mixes[0].n') == 'Night bowl'
    p.evaluate("restored('{\"v\":2,\"days\":{}}')"); assert p.evaluate('S.mixes.length') == 1, 'a broken copy changes nothing'
    p.context.close()

    # an update from version 1 keeps its prayers, water, sleep and settings, and the printed ACJU times
    old = dict(v=1, start='2026-12-28', zone='01', asr='shafi', hijri=-1, water=10, iqama=dict(fajr='05:20', dhuhr=15, jumuah=30, asr=15, maghrib=7, isha=15), alerts=dict(azan=True, iqama=True, before=5, day=True), days={'2026-12-28': dict(salah=dict(fajr='jamaah'), water=4, bed='21:45', up='04:50')})
    p = phone(b, at('2026-12-28 14:00'), old); wide(p, 'upgraded')
    assert p.evaluate('[S.pray.on,S.goals.water,day(today()).water,day(today()).salah.fajr,iqama("fajr"),S.style,S.place.cc].join()') == 'true,10,4,jamaah,320,halal,LK'
    do(p, 'open', 'prayer'); body = p.locator('#page').inner_text(); wide(p, 'prayer')
    for t in ('4:58 am', '6:21 am', '12:14 pm', '3:35 pm', '6:05 pm', '7:20 pm', 'ACJU'): assert t in body, t
    do(p, 'logSalah', 'dhuhr|2026-12-28'); do(p, 'setSalah', 'dhuhr|2026-12-28|alone'); do(p, 'logSalah', 'isha|2026-12-28'); assert p.locator('#sheet').is_hidden()
    do(p, 'open', 'qibla'); p.evaluate('for(let i=0;i<60;i++)heading(294,true)'); assert 'facing the qibla' in p.locator('#qmsg').inner_text(); do(p, 'back')
    do(p, 'open', 'prayset'); wide(p, 'prayset'); do(p, 'iqama', 'asr'); do(p, 'iqStep'); do(p, 'iqDone'); do(p, 'method'); do(p, 'setMethod', 'Karachi'); assert not p.evaluate('acju()')
    assert abs(p.evaluate("times('2026-12-28').maghrib") - 1085) <= 3, 'the calculation agrees with the printed table'
    assert p.evaluate('goodTable(TIMETABLE)&&!goodTable({...TIMETABLE,zones:TIMETABLE.zones.slice(1)})'); p.context.close()

    # time: summer time changes, midnight, and every city in the list
    p = live(b, '2027-03-13 23:59', 'US', 'New York', 'America/New_York')
    p.clock.run_for(90000); assert '14 March' in p.locator('.hero').inner_text()
    assert p.evaluate("[stamp('2027-03-13',480),stamp('2027-03-14',480)].map(t=>new Date(t).toISOString().slice(11,16)).join()") == '13:00,12:00'
    bad = p.evaluate("""()=>{const o=[];for(const cc in CITIES)CITIES[cc].forEach((c,i)=>{S.place=placeFrom(cc,i);for(const k of ['2027-01-05','2027-06-21','2027-12-21']){const t=times(k),s=sun(k),v=PRAYERS.map(p=>t[p]);if(!v.every(Number.isFinite)||v.some((x,j)=>j&&x<=v[j-1])||t.dhuhr<600||t.dhuhr>960||!(s.fajr<s.sunrise&&s.sunrise<s.asr&&s.asr<s.maghrib&&s.maghrib<s.isha))o.push(cc+c[0]+k);}});return o}""")
    assert not bad, bad[:5]
    bad = p.evaluate("""()=>{const o=[];for(const d of DISHES){const s=drawThing(d);if(/NaN|undefined/.test(s))o.push(d.key);const v=valOf(d.x);if(!(v[0]>(d.f==='c'?0:20)&&v[0]<1100))o.push(d.key+v[0]);}for(const i of ING.keys())if(/NaN|undefined/.test(alone(i)))o.push(i);return o}"""); assert not bad, bad[:8]
    assert p.evaluate("()=>{S.start='x';S.pray.on=true;return alerts().length}") > 300; p.context.close()

    # the private copy in the person's account: a cleared browser gets everything back
    fake = """window.__db=JSON.parse(localStorage.__db||'{}');window.__subs=[];window.__snap=()=>({docs:Object.entries(__db).map(([id,v])=>({id,data:()=>v})),metadata:{fromCache:false}});
      window.claude={use:async n=>n==='user'?{id:async()=>'u1'}:{collection:c=>({doc:id=>({set:async v=>{__db[id]=JSON.parse(JSON.stringify(v));localStorage.__db=JSON.stringify(__db);}}),onSnapshot:f=>{__subs.push(f);setTimeout(()=>f(__snap()),50);}})}};"""
    p = phone(b, at('2026-12-28 16:10'), extra=fake); do(p, 'step', '1'); do(p, 'step', '2'); do(p, 'begin'); do(p, 'water', '1'); p.clock.run_for(2000)
    assert p.evaluate("__db['d-2026-12-28'].data.water") == 1 and p.evaluate('Sync.state') == 'saved'
    p.evaluate("localStorage.removeItem('qawmah');localStorage.removeItem('qawmah.at')"); p.reload(); p.clock.run_for(1500)
    assert p.evaluate('day(today()).water') == 1 and p.locator('#page').is_hidden(); p.context.close()

    # other phones, places, hours and themes
    for w, h, cc, city, tz in ((320, 640, 'NG', 'Lagos', 'Africa/Lagos'), (360, 740, 'JP', 'Tokyo', 'Asia/Tokyo'), (430, 932, 'BO', 'La Paz', 'America/La_Paz')):
        for when in ('2026-12-28 05:40', '2026-12-28 13:30', '2026-12-28 22:30'):
            p = live(b, when, cc, city, tz, w, h, numbers=w != 360)
            p.evaluate('S.pray.on=true;draw()')
            for t in ('today', 'food', 'world', 'mix'): do(p, 'tab', t); wide(p, f'{w} {t}')
            for g in ('settings', 'progress', 'times', 'prayer', 'prayset', 'qibla', 'diet', 'place', 'pick', 'about', 'country|' + cc, 'thing|d:LK:Kottu roti', 'thing|i:rice'):
                p.evaluate("g=>ACT.open(g)", g); wide(p, f'{w} {g}')
            p.context.close()
    b.close()

assert not errors, errors[:5]
print('All screens work.')
