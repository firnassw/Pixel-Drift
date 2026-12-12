<div align="center">

<img src="icons/icon128.png" width="96" height="96" alt="Pixel Drift icon" />

# Pixel Drift

**Your new tab, alive.**

A Chrome new tab page where pixel creatures drift behind a frosted-glass search bar — koi, rockets, ghosts, donuts, and toy race cars, with an iPhone-style clock and shortcuts that are fully yours.

[![Manifest V3](https://img.shields.io/badge/Manifest-V3-4285F4?logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3)
[![Version](https://img.shields.io/badge/version-1.7.0-8b5cf6)](manifest.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-22c55e.svg)](LICENSE)
[![Vanilla JS](https://img.shields.io/badge/Vanilla-JavaScript-F7DF1E?logo=javascript&logoColor=black)](newtab.js)
[![No tracking](https://img.shields.io/badge/tracking-none-0ea5e9)](#privacy)

<img src="docs/preview.png" alt="Pixel Drift preview — pixel koi drifting behind the clock and glass search bar" width="100%" />

</div>

---

## Features

**Scenes & creatures**
- Eight animated pixel scenes, each with its own movement, personality, and ambient ASCII layer (bubbles, stars, sprinkles, speed lines…)
- Creatures fill the whole screen — full-size sprites, smaller mid-ground ones for depth, and a few big blurry ones floating in front
- They pass *behind* the clock and search bar, dimming smoothly as they cross, so the center stays alive and the text stays crisp
- Interactive: click empty space to feed the koi or startle the others; some creatures shy away from your cursor

**Clock & greeting**
- iPhone lock-screen style: full date over a big, clean clock
- Personal greeting with your name ("Good evening, Wahid")
- Optional 24-hour time, or switch back to a compact clock

**Search & shortcuts**
- Frosted-glass search bar — search the web or type a URL
- Custom shortcut chips under the search bar: add and remove your own sites, up to 12, wrapping neatly onto extra rows when full
- Seeded from your most visited sites on first run, then fully yours

**Menus that stay out of the way**
- Scene dock hidden until you click the palette button (bottom right) — a macOS-style dock with big pixel-logo tiles that swell as your cursor passes
- Customize opens a card dashboard: every setting is a big, plain-language card, with a search box to filter settings by simple words
- Auto-hide menus when idle, or hide them permanently for a completely clean page

**Light by design**
- The whole extension is about 110 KB — vanilla JS, no build step, no dependencies, subset fonts
- Animation pauses completely when the tab is hidden and resumes smoothly when you return
- Creatures render at a capped 30 fps, and `prefers-reduced-motion` gets a calm static scene

**Yours to tune**
- Plain-English settings with a one-line explanation under each — no manual needed
- Sliders for creature count (up to 300%), speed, and size, plus fine-tuning for pixel size, wiggle, depth, letter trails, and more
- Surprise scene on every new tab, if you like variety

## Scenes

| Scene | What drifts by | Key |
| --- | --- | --- |
| 🐠 Koi | Pixel koi with rising bubbles and ripples | `1` |
| 🪼 Jellyfish | Glowing jellyfish among drifting plankton | `2` |
| 🚀 Rocket | Rockets with flickering exhaust, stars, and shooting stars | `3` |
| 🪐 Planet | Ringed planets in slow orbit dust | `4` |
| 👻 Ghost | Floating ghosts with wispy trails | `5` |
| 🍩 Donut | Frosted donuts with falling sprinkles | `6` |
| 🌙 Moon | Crescent moons under twinkling stars | `7` |
| 🏎️ Hot Wheels | Toy race cars zooming past with exhaust flames and speed lines | `8` |

## Installation

Pixel Drift is not on the Chrome Web Store yet — install it in developer mode:

1. On this repo, click **Code → Download ZIP** (or clone it), then extract the ZIP.
2. Open `chrome://extensions` in Chrome.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and select the extracted folder (the one containing `manifest.json`).
5. Open a new tab. 🎉

> **Note:** settings and custom shortcuts are stored per installation. If you remove and reinstall the extension, shortcuts re-seed from your most visited sites.

## How to use

- **Pick a scene** — click the round palette button at the bottom right; the dock slides up. Pick a tile and the dock closes itself. `Esc`, clicking empty space, or the palette button again also closes it.
- **Customize** — click **Customize** (top right) or press `T`. Search settings by plain words (try "clock" or "menu"), flip switches, drag sliders — everything applies instantly.
- **Hide everything** — menus fade away on their own when idle. Press `H` to keep them hidden permanently; `H` again brings them back.

### Keyboard shortcuts

| Key | Action |
| --- | --- |
| `1`–`8` | Switch scene |
| `T` | Open / close Customize |
| `H` | Toggle permanent menu hide |
| `Esc` | Close the dock or Customize |

## Customize highlights

- **You** — your name for the greeting, big iPhone-style clock, 24-hour time
- **Shortcuts** — show/hide shortcut buttons, add your own sites, or switch back to your most visited sites
- **Menu** — menus hide themselves when idle, or keep them hidden all the time
- **Scenes** — visual scene picker, surprise scene each tab, creature count / speed / size
- **Fine-tuning** — click reach, startle strength, swim direction, wiggle, depth effect, pixel size, letter trails, blurry foreground creatures

## Permissions

| Permission | Why |
| --- | --- |
| `storage` | Save your settings and custom shortcuts |
| `search` | Run searches from the search bar |
| `topSites` | Seed shortcuts on first run / when you reset them |
| `favicon` | Show site icons on shortcut chips |

## Privacy

No analytics, no tracking, no accounts. Pixel Drift makes no network requests of its own — the only network activity is your own searches and Chrome loading favicons for your shortcuts. Settings and shortcuts stay in Chrome storage on your device (settings may sync through your Chrome profile, like any extension).

## Project structure

```
manifest.json   Extension manifest (Manifest V3)
newtab.html     New tab page markup
newtab.css      Styles — glass surfaces, clock, dock, dashboard
newtab.js       Creature simulation, scenes, UI, settings, shortcuts
icons/          Extension icons (16–128px)
fonts/          Geist + Geist Mono (SIL OFL 1.1, see fonts/OFL.txt)
docs/           README preview image
```

## Development

No build step, no dependencies — plain HTML, CSS, and vanilla JavaScript.

1. Edit the files.
2. Open `chrome://extensions` and click the reload icon on Pixel Drift.
3. Open a new tab to see your changes.

## Credits & license

MIT — see [LICENSE](LICENSE).

Pixel Drift is based on **ASCII Animals New Tab** by [Pawan-webdeveloper](https://github.com/Pawan-webdeveloper/Ascii-Animals-extension) (MIT License). This fork adds custom shortcuts, five new scenes (Rocket, Planet, Ghost, Donut, Moon) plus Hot Wheels, the iPhone-style clock with personal greeting, the palette-button scene dock, the Customize card dashboard with settings search, menu auto-hide/permanent-hide, ambient ASCII layers, and creatures that fill the full screen while dimming behind the center text.

Fonts (Geist, Geist Mono) are licensed under the [SIL Open Font License 1.1](fonts/OFL.txt).

---

<div align="center">

**Pixel Drift** — open a tab, watch the koi swim. 🐠

</div>
