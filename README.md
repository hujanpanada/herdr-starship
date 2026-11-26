# Herdr SPACESHIP (`starship`)

A dark retro-futuristic starship cockpit layout and theme for [Herdr](https://herdr.dev), featuring glowing status-reactive tabs, collapsible 4px-grid sidebar rail, animated telemetry & equalizer bays, live cable bus rail, and a command deck status bar.

![Starship Preview](preview.png)

## Included Files

- `layouts/starship.json` — Layout tree, headerless focused terminal panes, collapsible sidebar, side inspector stack, cable rail, and bottom command deck.
- `layouts/starship.svg` — Layout selector thumbnail for **Settings → Look**.
- `themes/starship.json` — Deep space dark palette (`#0b1018` terminal background, `#39e6f6` cyan working accent, `#c96ef5` active glow, `#3ee88b` done, `#ff5470` blocked).
- `mods/starship/` — Brand header (`Herdr SPACESHIP`), animated telemetry bay, footer actions, vertical cable rail, and bottom command deck.
- `mods/starship-spaces/` — Control Panel space & agent hierarchy list with folded `28×28` rail squares.
- `mods/starship-tabs/` — Starfield tab bar with active/working/blocked pulsing borders and Windows-styled SVG window controls.
- `RECIPE.md` — Detailed layout & mod build specification following Herdr's sharing format.

## Installation

Copy the folders into your Herdr config directory (`~/.config/herdr-app/` on macOS/Linux, `%USERPROFILE%\.config\herdr-app\` on Windows):

- `layouts/starship.json` and `layouts/starship.svg` → `layouts/`
- `themes/starship.json` → `themes/`
- `mods/starship/`, `mods/starship-spaces/`, `mods/starship-tabs/` → `mods/`

Then verify and switch to the layout:

```bash
herdr-app check ~/.config/herdr-app/mods/starship
herdr-app check ~/.config/herdr-app/mods/starship-spaces
herdr-app check ~/.config/herdr-app/mods/starship-tabs
herdr-app do layout.switch '{"name":"starship"}'
```

Or switch directly in Herdr via **Settings → Look** (`starship`).
