<img src="docs/Icon.svg" width="96" alt="">

# Qawmah · قَوْمَة

A daily plan for Muslims in Sri Lanka, by NOUSWAKE. Salah first, then sleep, food, strength and study, for twelve weeks. *Qawmah* is the standing up straight after ruku.

Android 8 or newer. It works offline, has no account, and keeps everything on the phone.

## Install

On your Android phone, tap **[Download Qawmah](https://github.com/Useroftea/Nouswake-Qawmah/raw/main/download/Qawmah.apk)**, open the file and allow the install. Version 1.0.0.

## In the app

- **Today**: a sky that follows the real time of day, a live countdown to the next azan or iqama, and one timeline for the whole day. Parts tied to a prayer move with it through the year. Water, sleep and energy.
- **Salah**: ACJU times for all 13 zones, iqama for each prayer (minutes after azan or a fixed time), Jumu'ah, a log and a qibla compass.
- **Exercise**: 20 exercises without gym equipment over 12 weeks. A 3D coach shows each one from any side, lights up the muscles that work, teaches it step by step, and counts your repetitions.
- **Food**: a week of simple Sri Lankan meals, each one illustrated, with home recipes, a protein count and a shopping list.
- **Alerts** at azan, before iqama, and for workout and bedtime. Every plan can be edited.
- Arabic and coding study cards are under Settings, More.

## How it works

The app is a small Java shell around offline web screens. If you want to be able to explain it, read the files in this order:

| File, in `app/src/main/assets` | What it does |
| --- | --- |
| `core.js` | The engine: time, prayer times, iqama, qibla, scores, alerts. No drawing. |
| `app.js` | The screens. Each is a function that returns HTML; `ACT` holds what every button does. |
| `plan.js`, `words.js` | Exercises, meals, the day, lessons and vocabulary |
| `scene.js` | The living sky, painted from the prayer times |
| `figures.js`, `coach.js` | Two poses for each exercise, and the 3D body that moves between them |
| `plates.js` | Draws every meal from its parts, and the recipes |
| `sync.js` | On claude.ai only: a private copy in the person's own account |

`MainActivity.java` is the window, compass, voice and saved copies. `Alerts.java` gives exact alerts, also after a restart. `tools/timetable.py` reads ACJU's PDFs and checks them.

**Prayer times** come from the [ACJU timetable](https://www.acju.lk/prayer-times/), 366 days for each zone, stored as minutes after midnight in `data/timetable.json`. They are inside the app, so they are right without internet, whatever time zone the phone is set to. A workflow reads ACJU's page every Monday, and the app asks this repository for a newer table once a day. Without internet it uses the table it was built with.

**Iqama** is not published by ACJU. Each masjid sets its own, so the app starts with common gaps that people change to match theirs.

**Hijri dates** are expected dates. ACJU confirms each month by moon sighting, and Settings can shift the date.

## Test and build

```sh
python3 tools/timetable.py --check
python3 tools/ui_test.py                   # needs Playwright and Chrome
python3 tools/pictures.py pictures         # the same, to look at
bash gradlew assembleDebug                 # needs JDK 17 and Android SDK 35
python3 tools/phone_test.py app/build/outputs/apk/debug/app-debug.apk pictures
```

The Android workflow does all of this and keeps the newest **unsigned** build on the `builds` branch. The signing key is not in this repository. For a signed build, set `QAWMAH_KEYSTORE` and `QAWMAH_KEY_PASSWORD`, then run `bash gradlew assembleRelease`. Copy the signed file to `download/Qawmah.apk`. Raise `versionCode` each time and always use the same key, or phones will refuse the update.

## Credits

Prayer times: All Ceylon Jamiyyathul Ulama. Fonts: Anek Latin and Scheherazade New (SIL Open Font License). Icons: Lucide (ISC). 3D: three.js (MIT). The food and exercise plans are general guidance, not medical advice.
