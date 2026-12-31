# Mazda Monitor

**English** · [Русский](README.ru.md) · [Українська](docs/README.uk.md) · [Español](docs/README.es.md) · [Deutsch](docs/README.de.md) · [Polski](docs/README.pl.md) · [Français](docs/README.fr.md) · [Italiano](docs/README.it.md) · [Português](docs/README.pt.md) · [Türkçe](docs/README.tr.md) · [Čeština](docs/README.cs.md) · [Română](docs/README.ro.md) · [Nederlands](docs/README.nl.md)

[USB setup](START-EN.txt) · [Controls](tweaks/mazda-monitor-beta10/README.md) · [Gallery · 20 screenshots](docs/gallery.md)

Turn the Mazda Connect screen into a second instrument panel. Check coolant temperature after a cold start, see which gear the automatic transmission has selected, or watch the lights change on a silver Mazda6.

> **Before downloading** · Desktop tested only. Target vehicle: 2016 Mazda6 GT (NA), 2.5 AT, CMU 74.00.324 NA N. You need a [prepared MZD v74 Tweaks 2.0.0 USB drive](https://github.com/piotrmocko/mzd-v74-tweaks/blob/2.0.0/wiki/Getting-started.md) with GUI API 2. Beta9 is optional.

![Grand Touring II with high beams on](docs/01.jpg)

*Dashboard examples use simulated Beta9 data. The language picker below is from Beta10.*

**[Download Beta10 · pre-release](https://github.com/dmitrybax89/Mazda-Monitor/releases/download/v0.10.0/Mazda-Monitor-Beta10-0.10.0.zip)** · [Release notes](https://github.com/dmitrybax89/Mazda-Monitor/releases/tag/v0.10.0)

For installation use the ZIP above. **Code → Download ZIP** contains the whole repository, including the desktop demo and [legacy Beta9](tweaks/mazda-monitor-beta9/README.md).

## Beta10 · 0.10.0 · 13 languages

English · Українська · Русский · Español · Deutsch · Polski · Français · Italiano · Português · Türkçe · Čeština · Română · Nederlands

On Overview, push the Commander up, rotate to a language and press to confirm. You can also tap **Settings → Language** or the language code on a detail tab. Back cancels the selection.

[Setup and controls](tweaks/mazda-monitor-beta10/README.md) · [Desktop demo](tools/preview_beta10.html)

For the demo, open the HTML in an extracted copy of the repository. Readings are simulated. Vehicle verification is pending.

**Beta10 · 0.10.0 · Experimental**

Desktop captures at 800 × 480 use simulated readings. In-car verification of this build is pending. Use while parked and rely on the factory instruments for warnings.

## Does it fit my car?

The target is a **2016 Mazda6 Grand Touring**, North America, 2.5 automatic, with CMU **74.00.324 NA N** and [MZD v74 Tweaks 2.0.0](https://github.com/piotrmocko/mzd-v74-tweaks/tree/2.0.0) (GUI API 2). Other models, regions and firmware versions are unverified. The viewer reads vehicle data without changing vehicle settings.

## Choose your dashboard

| Grand Touring II · 01 | Powertrain X · 14 | Minimal · 15 |
| --- | --- | --- |
| Tap the car to change angles. Watch the lamps, RPM dial and temperatures. | See the drivetrain illustration and status indicators. Choose from three car designs. | Large speed digits, gear, RPM and temperatures. Tap speed to return to Grand Touring II. |

| Powertrain X | Minimal |
| --- | --- |
| ![Cutaway dashboard](docs/14.jpg) | ![Large digital speed display](docs/15.jpg) |

## Dashboard examples

| Cold start · 33 °C | CarPlay track and D6 |
| --- | --- |
| [![Cold start · 33 °C](docs/cold.jpg)](docs/cold.jpg) | [![CarPlay track and D6](docs/media.jpg)](docs/media.jpg) |

| Braking and stop lamps | Wipers and fog lights |
| --- | --- |
| [![Braking and stop lamps](docs/brake.jpg)](docs/brake.jpg) | [![Wipers and fog lights](docs/fog.jpg)](docs/fog.jpg) |

[Gallery · 20 screenshots](docs/gallery.md)

![Language picker](docs/beta10-language.jpg)

## Beta10 first launch

1. Extract [Mazda-Monitor-Beta10-0.10.0.zip](https://github.com/dmitrybax89/Mazda-Monitor/releases/download/v0.10.0/Mazda-Monitor-Beta10-0.10.0.zip). Copy only `mazda-monitor-beta10` into the prepared USB drive’s `tweaks` folder. [Installation instructions](START-EN.txt).
2. After installation, open **Applications → Mazda Monitor beta10**. The defaults are English, km/h and °C.
3. Push the Commander up, rotate to your language and press to confirm. Press again on Overview to change units.
4. Push **down** or tap the gear icon. Choose **Theme** to try all three dashboards. Rotate to highlight an option and press to change it.

[Explore every tab and setting](tweaks/mazda-monitor-beta10/README.md) · [Report a problem](https://github.com/dmitrybax89/Mazda-Monitor/issues)

Include model year, region, CMU version, theme and steps to reproduce. Crop out coordinates, VIN, track information and personal details. Keep raw logs and dumps private.

## License

Free for personal, non-commercial use. You can install the app, modify it privately, share official links and submit pull requests. Selling copies, charging for installation, distributing builds outside the permitted contribution process or publishing a renamed version requires prior written permission. Third-party terms still apply.

[English license](LICENSE) · [Русский](LICENSE.ru.md)
