<img src="docs/Icon.svg" width="96" alt="">

# Spoonrise

Food from every country, on your time. By NOUSWAKE.

A food diary and meal planner that works anywhere in the world without internet. Android 8 or newer. No account, no ads, no tracking.

## Install

On your Android phone, tap **[Download Spoonrise](https://github.com/Useroftea/Nouswake-Spoonrise/raw/main/download/Spoonrise.apk)**, open the file and allow the install. Version 2.0.1.

If you had Qawmah 1.0, this installs over it and keeps your saved days.

## In the app

- **Today**: a sky that follows the real sun in your city, a countdown to the next meal, an idea of what to eat, and one timeline for the day. Water and sleep.
- **My food**: what you ate, meal by meal, drawn on one plate. Energy, protein, fibre, vegetables and fruit. The numbers can be hidden.
- **World**: 730 dishes from 213 places, including every United Nations member, and almost 5,000 single foods. Search works with the names people use at home: brinjal, eggplant or aubergine.
- **Mix**: put any ingredients together, watch the plate and the numbers change, save it and eat it. Any dish can be opened and changed. *Surprise me* invents a new one.
- **Diets and allergies**: halal-friendly, vegetarian, vegan, fish only, and twelve things to leave out.
- **Your place**: 1,979 cities in 236 countries and places, with their own time zone and summer time. 12 or 24 hours, grams or ounces, kcal or kJ.
- **Prayer times**, off until you want them: worked out for your city, with twelve calculation methods, iqama, a log and a qibla compass. In Sri Lanka they are the printed ACJU timetable.
- **Reminders** for meals, water, bedtime and prayers, also when the app is closed.

## How it works

A small Java shell around offline web screens. There is no framework, so it can be read from top to bottom. In this order:

| File, in `app/src/main/assets` | What it does |
| --- | --- |
| `core.js` | The engine: time zones, food values, diets, ideas, search, sun and prayer times, alerts. No drawing. |
| `app.js` | The screens. Each is a function that returns HTML; `ACT` holds what every button does. |
| `art.js` | Draws any dish or mixture from what is in it |
| `scene.js` | The living sky |
| `brand.js`, `icons.js` | The logo and icons |
| `foods.js`, `usda.js`, `places.js` | Data, made by `tools/build_data.js` |
| `times.js` | The ACJU timetable |
| `sync.js` | On claude.ai only: a private copy in the person's own account |

`MainActivity.java` is the window, compass and saved copies. `Alerts.java` gives exact reminders, also after a restart.

### Add a dish

One line in `content/dishes.txt`, under its country code:

```
Kottu roti|m|r|roti 130,chicken 70,egg 50,cabbage 40,carrot 40,leek 30,oil 12
```

That is the name, when it is eaten (`b` breakfast, `m` main, `s` snack, `d` drink), how it is drawn (`p` plate, `b` bowl, `n` noodles, `r` one pan, `f` flat, `w` wrap, `k` skewers, `d` dumplings, `s` slice, `c` cup), and the grams of each ingredient for one person. Ingredients are in `content/ingredients.txt`. Then run:

```sh
npm i --no-save tempo-food-db city-timezones world-countries adhan
node tools/build_data.js
```

## Send an update

1. Raise `versionCode` and `versionName` in `app/build.gradle`, and `APP` at the top of `app.js`, to the same numbers.
2. Push. The Android workflow tests it and leaves an **unsigned** APK on the `builds` branch.
3. Sign it with the same key as before and save it as `download/Spoonrise.apk`. With another key, phones refuse the update. The key is not in this repository and must never be.
4. Put the new numbers and one sentence in `data/latest.json`. Every phone looks at that file once a day and offers the update.

## Test

```sh
python3 tools/timetable.py --check
python3 tools/ui_test.py                   # needs Playwright and Chrome
python3 tools/pictures.py pictures         # the same screens, to look at
bash gradlew assembleDebug                 # needs JDK 17 and Android SDK 35
python3 tools/phone_test.py app/build/outputs/apk/debug/app-debug.apk pictures
```

## Where the numbers come from

- Food values: [USDA FoodData Central](https://fdc.nal.usda.gov), SR Legacy, public domain. Dishes are typical home portions, so their numbers are estimates.
- Goals start at the European Union reference intakes for an average adult (2,000 kcal, 50 g protein) and the World Health Organization minimum of 400 g of vegetables and fruit and 25 g of fibre. This is general information, not medical advice.
- Sun and prayer times: [adhan-js](https://github.com/batoulapps/adhan-js) (MIT). Sri Lanka: the [All Ceylon Jamiyyathul Ulama timetable](https://www.acju.lk/prayer-times/), checked every Monday by a workflow.
- Cities: city-timezones (MIT). Countries: world-countries (ODbL). Font: Anek Latin (SIL Open Font License). Icons: Lucide (ISC).
