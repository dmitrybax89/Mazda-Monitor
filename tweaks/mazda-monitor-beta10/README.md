# Mazda Monitor beta10 · 0.10.0

**English** | [Русский](README.ru.md)

## Beta10 · 0.10.0 · 13 languages

English · Українська · Русский · Español · Deutsch · Polski · Français · Italiano · Português · Türkçe · Čeština · Română · Nederlands

On Overview, push the Commander up, rotate to a language and press to confirm. You can also tap **Settings → Language** or the language code on a detail tab. Back cancels the selection.

![Language](../../docs/beta10-language.jpg)

### Installation

Mazda6 GT 2016 NA · CMU 74.00.324 NA N

Use a prepared MZD v74 Tweaks 2.0.0 USB drive with GUI API 2. Back up JCI and USB. Park in P, apply the parking brake and keep power stable. Keep Beta9 for rollback.

1. Copy only tweaks/mazda-monitor-beta10 into USB tweaks. Check /tweaks/mazda-monitor-beta10/manifest.conf and assets/languages.js.
2. Select Interface → Mazda Monitor beta10 → Install in the installer. Stop on errors. Wait for completion and restart when prompted.
3. Open Applications → Mazda Monitor beta10. Allow up to six seconds. Push Up on Overview, rotate and press to select a language. Back cancels.

To update, uninstall Beta10 and install the replacement. For rollback choose Uninstall for Beta10 alone. Do not use Scripts Runner.

While parked, check accented characters and reopen to verify persistence. Compare the display with the cluster after 30 seconds. If glyphs are missing, readings differ or the app stalls, save a redacted photo and roll back to Beta9.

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
