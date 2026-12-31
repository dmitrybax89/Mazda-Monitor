# Mazda Monitor beta10 · 0.10.0

Mazda6 GT 2016 NA · 2.5 AT · CMU 74.00.324 NA N

**English** | [Русский](README.ru.md)

## Beta10 · 0.10.0 · 13 languages

English · Українська · Русский · Español · Deutsch · Polski · Français · Italiano · Português · Türkçe · Čeština · Română · Nederlands

On Overview, push the Commander up, rotate to a language and press to confirm. You can also tap **Settings → Language** or the language code on a detail tab. Back cancels the selection.

![Language](../../docs/beta10-language.jpg)

### Installation

Follow the [Beta10 USB guide](../../START-EN.txt) for installation, checks, updates and removal. The [release ZIP](https://github.com/dmitrybax89/Mazda-Monitor/releases/tag/v0.10.0) requires a prepared [MZD v74 Tweaks 2.0.0 drive](https://github.com/piotrmocko/mzd-v74-tweaks/blob/2.0.0/wiki/Getting-started.md) with GUI API 2. Beta9 is optional.

While parked, check accented characters and reopen to verify persistence. Compare the display with the cluster after 30 seconds. If glyphs are missing, readings differ or the app stalls, save a redacted photo and uninstall Beta10.

## Commander and touch

| Task | Commander | Touch |
| --- | --- | --- |
| Open Settings | Push down on Overview | Tap the gear icon |
| Change language | Push up on Overview | Settings → Language |
| Change units | Press on Overview | Settings → Units |
| Browse tabs | Push left or right from Overview | Open the list at bottom right if tabs are hidden, then tap a tab |
| Flip a detail page | Push up or down | Tap the active detail tab again |
| Open Trip | Settings → Trip | Tap the clock |
| Go back | Press Back | Tap the upper-left arrow |

Rotate to move through settings. Press to change the focused option. The four unit combinations pair mph or km/h with °C or °F. Language, units and theme persist when local storage is available.

## Customize Overview

- **Theme** selects Grand Touring II, Powertrain X or Minimal. Tap the speed digits to switch between Grand Touring II and Minimal.
- **View** changes between front and rear. You can also tap the car. **Model** in Powertrain X changes the illustration (2016 GT, 2015, 2018+). This does not extend vehicle compatibility.
- **Appearance** offers Auto, Normal and Night on Grand Touring II and Minimal. Turn **Motion** off to reduce animation.
- **Clock** uses Auto by default. If time is unavailable, adjust hours and minutes and choose Save. An asterisk marks manual time until exit or 24 hours. Select Auto to restore automatic time.
- **RPM step** rounds the displayed number to 1, 10, 50 or 100 RPM. The default is 50. Trip shows unrounded RPM.
- **Polling** offers Fast, Standard and Experimental. Try Standard if the screen stutters or audio skips. Choose **Done** to close Settings.

## Read the screens

**Overview** shows speed, RPM, selector, temperatures, fuel and available light, brake and wiper states. With CarPlay connected, title and artist may appear if the car supplies them. D with a dash means the current gear number is missing.

**Dynamics** includes engine load, pedal and brake signals. **Systems** covers electrical, lighting and climate data. **Service** shows maintenance fields and codes. Each has two pages.

**SMDB** is the field browser. Rotate to select a group or field, then press to open. Left/right pages through the list. Back returns through the list and groups to Overview. RAW and HEX are uncalibrated data. Keep location fields private.

**Trip** shows distance accumulated during Overview, brake readings, query time, cycle time and errors. After 30 seconds compare profiles under the same conditions. Query time alone cannot tell you how fresh the reading is.

## Common questions

- **No readings?** A dash means unavailable. Reopen while parked. If the problem persists, note the profile and Trip errors. Short changes can be missed.
- **Why does the gauge differ?** Fuel and low beams are estimates. The fuel display turns amber below 15%. Coolant colors below 50 °C, at 105–110 °C and above 110 °C are blue, amber and red respectively. These are display conventions, not verified factory warning thresholds.
- **Doors, trunk, parking brake or SPORT?** Beta10 does not provide reliable live status for these. Use the factory indicators. Do not interpret PAD fields as pad wear percentages.
- **Missing from Applications?** Check the USB folder level, installation status and requested reboot. Stop on installer errors and follow the [rollback steps](../../START-EN.txt).
