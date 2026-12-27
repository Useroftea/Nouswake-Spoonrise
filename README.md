<img src="docs/Icon.svg" width="96" alt="">

# Qawmah · قَوْمَة

A daily plan for Muslims in Sri Lanka, by NOUSWAKE. Salah first, then sleep, food, strength and study, for twelve weeks. *Qawmah* is the standing up straight after ruku.

Android 8 or newer. It works offline, has no account, and keeps everything on the phone.

## In the app

- **Today**: a live countdown to the next azan or iqama, the sun's path, and a day built around the five prayers. Water, sleep and energy.
- **Salah**: ACJU times for all 13 zones, iqama for each prayer (minutes after azan or a fixed time), Jumu'ah, a log, and a qibla compass.
- **Body**: 20 exercises with moving figures and no gym equipment, a 12-week plan, set and rest timers, weight and waist.
- **Food**: a week of simple Sri Lankan meals, a protein count and a shopping list.
- **Learn**: 277 Arabic words for technology with spaced review and sentence building, 36 coding lessons to do without AI, and 32 interview cards.
- **Alerts** at azan, before iqama, and for workout, study and bedtime. Every plan can be edited.

## How it works

The app is a small Java shell around offline web screens. If you want to be able to explain it, read the files in this order:

| File | What it does |
| --- | --- |
| `app/src/main/assets/core.js` | The engine: time, prayer times, iqama, qibla, scores, word review, alerts. No drawing. |
| `app/src/main/assets/app.js` | The screens. Each is a function that returns HTML; `ACT` holds what every button does. |
| `app/src/main/assets/plan.js`, `words.js` | Exercises, meals, the day, lessons and vocabulary |
| `app/src/main/assets/figures.js` | Exercise figures: two poses, and the drawing slides between them |
| `app/src/main/java/io/nouswake/qawmah/MainActivity.java` | The window, compass, Arabic voice and saving a copy |
| `app/src/main/java/io/nouswake/qawmah/Alerts.java` | Exact alerts, one after another, also after a restart |
| `tools/timetable.py` | Reads ACJU's PDFs and checks them |

**Prayer times** come from the [ACJU timetable](https://www.acju.lk/prayer-times/), 366 days for each zone, stored as minutes after midnight in `data/timetable.json`. They are inside the app, so they are right without internet. A workflow reads ACJU's page every Monday, and the app asks this repository for a newer table once a day. That needs the repository to be public; until then the app uses the table it was built with.

**Iqama** is not published by ACJU. Each masjid sets its own, so the app starts with common gaps that people change to match theirs.

**Hijri dates** are expected dates. ACJU confirms each month by moon sighting, and Settings can shift the date.

## Test and build

```sh
python3 tools/timetable.py --check
python3 tools/ui_test.py pictures          # needs Playwright and Chrome
bash gradlew assembleDebug                 # needs JDK 17 and Android SDK 35
python3 tools/phone_test.py app/build/outputs/apk/debug/app-debug.apk pictures
```

The Android workflow does all of this and keeps the newest **unsigned** build on the `builds` branch. The signing key is not in this repository. For a signed build, set `QAWMAH_KEYSTORE` and `QAWMAH_KEY_PASSWORD`, then run `bash gradlew assembleRelease`. Raise `versionCode` each time and always use the same key, or phones will refuse the update.

## Credits

Prayer times: All Ceylon Jamiyyathul Ulama. Fonts: Anek Latin and Scheherazade New (SIL Open Font License). Icons: Lucide (ISC). The food and exercise plans are general guidance, not medical advice.
