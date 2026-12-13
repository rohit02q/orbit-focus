# Orbit Focus

A calm brain-focus game for mobile. Numbers sit on concentric rings that keep turning. Find them in order before the pink border runs out.

Pure HTML, CSS and JavaScript. No libraries, no build step. Installable as a PWA and fully playable offline.

---

## How to play

1. Tap **Start** on the home screen and choose your settings.
2. Tap the numbers in order: `1, 2, 3 ...` up to your target.
3. Every correct number gets a solid pink circle behind it.
4. Finish the sequence before time runs out to win.

The game ends if you tap a wrong number or the time runs out. After a loss, the number you were looking for pulses on the board.

### What moves
- All rings rotate in the same direction, each at a different angular speed.
- The direction reverses at every quarter of the selected time (at 25%, 50% and 75%), with a smooth turn-around.
- The pink border around the board shrinks with the time left. The timer sits below the board.

---

## Setup options

| Option | Choices | Default |
|---|---|---|
| Time | 30s, 60s, 90s, 120s, 180s, or any custom value (5 to 3600 s) | 90s |
| Board numbers | Any `From` and `To` (up to 99 numbers) | 1 to 60 |
| Numbers to find | 10, 20, 30, 40, All, or custom | 40 |
| Rotation speed | Off, Slow, Normal, Fast | Normal |
| Sound | On or off | On |
| Vibration | On or off | On |

Examples:
- 60 numbers on the board, find the first 40 (the other 20 are distractors).
- Board 1 to 40, find all 40 in 20 seconds.
- Board 1 to 20 with only a few rings, so the numbers sit further apart.

With fewer numbers the game uses fewer rings and spreads them out. With more numbers it adds rings (up to 6) and keeps spacing readable.

Settings and your best time for each configuration are saved on the device.

---

## Sound

All sounds are synthesized in the browser with the Web Audio API. There are no audio files.

- Correct tap: a soft bell note that climbs a pentatonic scale as you progress.
- Wrong number: two gentle falling tones.
- Direction change: a soft low glide.
- Win: a calm rising arpeggio with reverb.
- Time up: a slow descending phrase.

---

## Run locally

Service workers need `localhost` or HTTPS, so open the project through a small server instead of double-clicking `index.html`.

```bash
cd orbit-focus
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser. To test on a phone on the same Wi-Fi, use your computer's IP, for example `http://192.168.1.5:8000`. Note that installing as an app on a phone needs HTTPS, so use a hosted link for that.

---

## Host it

Upload the folder as-is to any static host:

- **Netlify**: drag and drop the folder at app.netlify.com/drop
- **GitHub Pages**: push the folder to a repo and enable Pages
- **Cloudflare Pages** or **Render (Static Site)**

All of these serve HTTPS, which is required for install and offline mode.

---

## Install as an app (PWA)

- **Android / Chrome**: open the hosted link, then tap the **Install app** button on the home screen (or Chrome menu, Install app).
- **iPhone / Safari**: Share, then **Add to Home Screen**.
- **Desktop Chrome / Edge**: use the install icon in the address bar.

After the first load the whole game is cached, so it works with no internet.

---

## Project structure

```
orbit-focus/
  index.html            Screens: home, game, setup sheet, pause, result
  style.css             Dark theme, layout, components
  app.js                Game logic, canvas drawing, sound, settings, PWA hooks
  sw.js                 Service worker (cache first, updates in the background)
  manifest.webmanifest  PWA manifest
  icons/
    logo.svg            Game logo
    icon-192.png        PWA icon
    icon-512.png        PWA icon
    icon-maskable-512.png  Maskable PWA icon (Android adaptive)
```

---

## Customize

| What | Where |
|---|---|
| Ring speeds | `BASE` array in `app.js` (radians per second, inner ring first) |
| Speed presets | `data-speed` values in the `#speedSeg` buttons in `index.html` |
| Time templates | `data-time` chips in `#timeChips` in `index.html` |
| Accent color | `--pink` in `style.css`, and `PINK` in `app.js` |
| Tap forgiveness | hit radius in the `pointerdown` handler in `app.js` |
| Max ring count | `clamp(Math.ceil(N / 16), 1, 6)` in `buildBoard()` |
| Game name | `index.html`, `manifest.webmanifest`, `sw.js` cache name |

### After you change files
Bump `VERSION` in `sw.js` (for example `orbit-focus-v2`). Otherwise installed copies keep showing the old cached files.

---

## How it works (short)

- The board is drawn on a single `<canvas>` with `requestAnimationFrame`, scaled for the device pixel ratio, so it stays smooth on phones.
- Each ring has its own angular speed. A shared direction value eases between `+1` and `-1` at each quarter of the time.
- Taps are hit-tested against the live position of every number. The nearest number inside a small radius is selected.
- The game pauses automatically when the tab is hidden or when Back is pressed, and the paused time is not counted.

---

## Browser support

Any modern mobile or desktop browser with Canvas, Web Audio and Service Workers (Chrome, Edge, Safari, Firefox). Vibration works only where the browser supports it (mostly Android).
