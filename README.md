<div align="center">

<img src="icons/icon128.png" width="96" height="96" alt="Pixel Drift icon" />

# Pixel Drift — New Tab

**A calm, animated new tab page for Chrome.**
Pixel creatures drift behind a frosted-glass search bar — feed the koi, boost the rockets, spook the ghosts, race the Hot Wheels cars.

![Pixel Drift preview](docs/preview.png)

</div>

## Features

- **Eight animated scenes** — Koi, Jellyfish, Rocket, Planet, Ghost, Donut, Moon, and Hot Wheels (pixel toy race cars zooming past with exhaust flames), each with its own movement and personality. Scenes are rich and alive: full-size creatures, smaller mid-ground ones for depth, and a themed ambient ASCII layer drifting behind them — rising bubbles and ripples for the koi, plankton for the jellyfish, twinkling stars (plus the odd shooting star) for rockets and moons, orbit dust for planets, wisps for ghosts, falling sprinkles for donuts, and speed lines with checkered-flag edges for Hot Wheels. The "How many creatures" slider scales creatures and ambient sparkles together.
- **Interactive** — click empty space to feed the koi or startle the others; some creatures shy away from your cursor.
- **Custom shortcuts** — add, remove, and reorder your own shortcut chips under the search bar (Customize panel → Shortcuts). Seeded from your top sites on first run, then fully yours.
- **iPhone-style clock** — lock-screen date over a big, clean time, with a personal greeting ("Good afternoon, Wahid" — set your name in Customize).
- **Theme button + dock menu** — the scene dock stays hidden until you click the round palette button at the bottom right: a macOS-style dock slides up with big colorful tiles, each with its own pixel-art logo (koi, jellyfish, rocket, planet, ghost, donut, moon, race car) that swell as your cursor passes; picking a scene closes the dock again. Customize opens a card dashboard — a centered control-center modal where every setting is a big, friendly card, with a search box to filter settings by plain words (try “clock” or “menu”).
- **Hide the menu** — the theme and Customize buttons fade away when idle (move the mouse to bring them back), or hide them permanently for a completely clean page (press `H`).
- **Creatures fill the whole screen** — sprites drift everywhere, passing behind the clock, greeting, and search bar and dimming smoothly as they cross, so the center stays alive and the text stays crisp.
- **Easy to customize** — plain-English settings with a short explanation under each one, plus a first-run hint so you never get lost.
- **No tracking** — everything runs locally; settings and shortcuts stay in Chrome storage.

## Installation

1. Download or clone this repository.
2. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode** (top right).
4. Click **Load unpacked** and select the folder containing `manifest.json`.
5. Open a new tab.

> Note: custom shortcuts and settings are stored per installation. If you remove and reinstall the extension, shortcuts re-seed from your top sites.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `1`–`8` | Switch scene (Koi, Jellyfish, Rocket, Planet, Ghost, Donut, Moon, Hot Wheels) |
| `H` | Toggle permanent menu hide |
| `T` | Open/close the Customize panel |
| `Esc` | Close the scene dock / Customize panel |

## Customize

Click the **round palette button at the bottom right** to open the scene dock and pick a scene (or press `1`–`8` anytime). The dock closes after you pick, when you click the palette button again, click empty page area, or press `Esc`. Click **Customize** (top right) or press `T` to open the card dashboard. Every setting is a card with a plain-English description; use the search box at the top to filter cards, and pick a scene from the visual tile grid (the playing scene is marked ▶ PLAYING). Close with `Esc`, the × button, or by clicking outside the dashboard.

Cards are grouped by section:

- **You** — your name for the greeting, big iPhone-style clock, 24-hour time.
- **Shortcuts** — show/hide the shortcut buttons, add your own sites, or switch back to your most visited sites.
- **Menu** — the theme button hides itself when idle (mouse move brings it back), or keep the menu hidden all the time (press `H` to bring it back).
- **Scenes** — surprise scene each tab, how many creatures, their speed and size.
- **Fine-tuning** — click reach, startle strength, swim direction, wiggle, depth effect, pixel size, letter trails, blurry foreground creatures.

## Permissions

| Permission | Why |
| --- | --- |
| `storage` | Save settings and custom shortcuts |
| `search` | Run searches from the search bar |
| `topSites` | Seed shortcuts on first run / reset |
| `favicon` | Show site icons on shortcut chips |

## Privacy

No analytics, no tracking, no network requests of its own. Your settings and shortcuts never leave your browser.

## Project structure

```
manifest.json   Extension manifest (Manifest V3)
newtab.html     New tab page markup
newtab.css      Styles (glass surfaces, clock, Customize panel)
newtab.js       Creature simulation, UI, settings, shortcuts
icons/          Extension icons
fonts/          Geist + Geist Mono (SIL OFL 1.1, see fonts/OFL.txt)
docs/           README preview image
```

## License & credits

MIT — see [LICENSE](LICENSE).

Based on **ASCII Animals New Tab** by [Pawan-webdeveloper](https://github.com/Pawan-webdeveloper/Ascii-Animals-extension), MIT License. This fork adds custom shortcuts, new scenes (Rocket, Planet, Ghost, Donut, Moon, Hot Wheels), the iPhone-style clock, menu auto-hide/permanent-hide, and creatures that drift across the full screen, dimming behind the center text.

Fonts (Geist, Geist Mono) are licensed under the SIL Open Font License 1.1.
