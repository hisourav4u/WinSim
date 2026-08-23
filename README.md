# WinSim — Windows XP & Vista, in a tab

Boot, login, desktop. A working recreation of Windows XP and Vista that runs in a
browser tab: a real window manager with drag, resize, minimise, focus order and a
taskbar, plus eight applications that actually do things rather than showing
screenshots.

Both eras are rebuilt from memory of the real thing, down to the startup sounds and
the shape of the Start button.

## Inside

- A window manager (drag, resize, minimise, z-order, taskbar).
- Eight working apps — not screenshots.
- Startup and UI sounds synthesised with the Web Audio API.
- Switch between the XP and Vista looks.

## How it's built

Vanilla JavaScript and CSS in a single `index.html`. No framework, no bundler, no
assets — the sounds are generated in code and the chrome is all CSS.

## Run

Open `index.html` in any modern browser, or serve the folder:

```
python3 -m http.server
```

## Licence

MIT — see [LICENSE](LICENSE).
