#!/usr/bin/env python3
"""Installs the APK on a connected phone or emulator, uses it and saves pictures.
   python3 tools/phone_test.py app-debug.apk folder"""
import json, os, re, subprocess, sys, time
from html import unescape

APK, OUT = sys.argv[1:3]
os.makedirs(OUT, exist_ok=True)
PK = 'io.nouswake.qawmah'


def adb(*a):
    return subprocess.run(['adb', *a], capture_output=True, timeout=420).stdout


def sh(*a):
    return adb('shell', *a).decode('utf8', 'replace')


def pic(name):
    time.sleep(1.5)
    open(f'{OUT}/{name}.png', 'wb').write(adb('exec-out', 'screencap', '-p'))


def dump():
    for _ in range(5):  # a screen that moves can refuse to be read; try again
        sh('rm', '-f', '/sdcard/u.xml')
        if 'dumped' in sh('uiautomator', 'dump', '/sdcard/u.xml', '2>&1'):
            break
        time.sleep(1)
    return unescape(adb('exec-out', 'cat', '/sdcard/u.xml').decode('utf8', 'replace'))


def tap(text, tries=8, menu=False):
    for _ in range(tries):
        page = dump()
        if "isn't responding" in page and text != 'Close app':
            tap('Close app', 2)  # an emulator helper, not this app
            continue
        nodes = list(re.finditer(r'<node[^>]*?text="([^"]*)"[^>]*?content-desc="([^"]*)"[^>]*?bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', page))
        for m in reversed(nodes) if menu else nodes:  # the menu bar comes last, on top of the page
            t, a, b, c, d = (m[1] + ' ' + m[2]), *map(int, m.groups()[2:])
            if text in t and c > a and d > b:
                sh('input', 'tap', str((a + c) // 2), str((b + d) // 2))
                time.sleep(1.5)
                return
        time.sleep(2)
    pic('stuck')
    open(f'{OUT}/stuck.xml', 'w').write(dump())
    raise SystemExit(f'could not find {text}')


def alerts():
    xml = unescape(sh('run-as', PK, 'cat', f'/data/data/{PK}/shared_prefs/alerts.xml'))
    return json.loads(re.search(r'<string name="list">(.*?)</string>', xml, re.S)[1])


print(adb('install', '-r', APK).decode())
if int(sh('getprop', 'ro.build.version.sdk')) >= 33:
    sh('pm', 'grant', PK, 'android.permission.POST_NOTIFICATIONS')
for scale in ('animator_duration_scale', 'transition_animation_scale', 'window_animation_scale'):
    sh('settings', 'put', 'global', scale, '0')  # reduced motion, so the screens hold still to be read
adb('logcat', '-c')
time.sleep(15)
sh('am', 'start', '-W', '-n', PK + '/.MainActivity')
time.sleep(10)
pic('1-welcome')
tap('Begin week 1 today')
pic('2-today')

plan = alerts()
assert len(plan) > 300, len(plan)
print(len(plan), 'alerts planned, first:', plan[0]['title'])
assert PK in sh('dumpsys', 'alarm'), 'no alarm was set'

tap('Salah', menu=True); pic('3-salah')
tap('Exercise', menu=True); time.sleep(4); pic('4-exercise')
tap('Food', menu=True); time.sleep(1); pic('5-food'); tap('How to make it'); pic('6-meal'); tap('I ate this')
sh('am', 'force-stop', PK)
sh('am', 'start', '-W', '-n', PK + '/.MainActivity'); time.sleep(6)
assert 'Begin week 1' not in dump(), 'the start was forgotten'
tap('Food', menu=True); time.sleep(1); tap('How to make it'); time.sleep(1)
state = sh('run-as', PK, 'ls', '-R', f'/data/data/{PK}/app_webview')
assert 'leveldb' in state, 'nothing was saved'
sh('input', 'keyevent', '4'); time.sleep(1)
sh('input', 'keyevent', '4'); time.sleep(1)

# move the clock to 20 seconds before the next azan, with the app closed, and wait for the alert
adb('root'); time.sleep(4); adb('wait-for-device')
sh('input', 'keyevent', '3')
azan = next(a for a in alerts() if a['kind'] == 'azan' and a['at'] / 1000 > time.time() + 120)
sh('settings', 'put', 'global', 'auto_time', '0')
sh('date', '@' + str(azan['at'] // 1000 - 20))
shown = False
for _ in range(20):
    time.sleep(4)
    if azan['title'] in sh('dumpsys', 'notification', '--noredact'):
        shown = True
        break
sh('cmd', 'statusbar', 'expand-notifications'); pic('8-alert')
assert shown, 'the azan alert did not come'
print('alert came:', azan['title'])

log = adb('logcat', '-d').decode('utf8', 'replace')
open(f'{OUT}/log.txt', 'w').write('\n'.join(x for x in log.splitlines() if 'chromium' in x or 'AndroidRuntime' in x or 'qawmah' in x))
assert not re.search(r'FATAL EXCEPTION[^\n]*\n[^\n]*Process: ' + re.escape(PK), log), 'the app crashed'
assert not [x for x in log.splitlines() if 'Uncaught' in x and 'chromium' in x], 'a screen had an error'
print('works on the phone')
