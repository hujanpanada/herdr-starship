# Starship

A dark starship cockpit layout and theme for Herdr (`starship`). Across the top runs a starfield tab bar with custom vector window buttons and glowing status-reactive tab pills; on the left sits a `272px` Control Panel sidebar (collapsing cleanly into a uniform `44px` icon rail with `28×28` squares) framed by a `Herdr SPACESHIP` header, animated telemetry & equalizer bay, and action footer; in the center is a headerless terminal/agent pane surrounded by crisp `2px` cyan focus framing and a `16px` animated cable bus rail on the right edge; and along the bottom sits a `48px` bridge command deck with machine/branch/agent counts, quick-toggle console buttons, pulsing indicator LEDs, and a live clock.

![Starship](preview.png)

## What you see

- **Root & Chrome (`layouts/starship.json`, `themes/starship.json`):** Frameless window (`titlebar: "none"`, `background: "#0f141f"`, `divider: 2px #46536e`, `terminal_padding: [12, 12]`) using the `starship` theme (`background: "#0b1018"`, `chrome: "#191f2d"`, `surface: "#141a26"`, `foreground: "#e4ecf7"`, `muted: "#8fa0bc"`, `dim: "#5f6e8a"`, `accent: "#39e6f6"`, `working: "#39e6f6"`, `blocked: "#ff5470"`, `done: "#3ee88b"`). Elements follow a `4px` spacing grid and `10 / 11 / 12 / 16px` typography scale.
- **Left Sidebar (`sidebar`, `272px` unfolded / `44px` folded on Windows & Linux / `76px` folded on macOS, `bg: "#191f2d"`):**
  - **Brand header (`48px`, `bg: "#1b2130"`, `border-b: 1px #46536e`):** Bold `16px` `"Herdr"` title, `10px` cyan `"SPACESHIP"` badge (`#142436` fill, `#39e6f666` border, `#39e6f6` text), and `28×28` square buttons for space/tab picker search and sidebar collapse toggle. When collapsed, shows only the centered `28×28` toggle button (omitted on macOS so traffic lights have room at `[12, 16]`).
  - **Control Panel (`spaces`, `weight: 1`, `min: 120`, `bg: "#111622"`):** `40px` `"CONTROL PANEL"` header (`#1b2131`, `12px` semibold `#9fb2d1`) with a `24×24` `+` new-space button on the right (switches to `28×28` centered when folded). Below it, scrollable spaces grouped by machine (`miawh`, `~`, remote machines) and their child agent/pane rows (`12px` text), or numbered `28×28` space squares (`1`, `2`, ...) with `4px` status pips when collapsed.
  - **Telemetry Bay (`telemetry-bottom`, `72px`, `bg: "#111622"`):** Framed riveted starfield box (`#090c16` with `starfield-panel.svg`), 2 animated rocker switches, 2×4 LED indicator grid, `eq-bars.svg` equalizer strip, and a `36px` vertical 4-cable bundle (`#39e6f6`, `#f2c14e`, `#c96ef5`, `#ff5470`) with metallic clamps. Hides cleanly when sidebar is folded.
  - **Footer (`sidebar-footer`, `68px`, `bg: "#1a202e"`, `border-t: 1px #46536e`):** Two `28px`-tall rows (`Settings` and `Add machine`) with `16px` icons and an app-update dot when an update is ready. Both shrink to `28×28` centered icon squares when folded.
- **Work Area (`work` column):**
  - **Tab Bar (`tabs`, `44px`, `bg: "#090d16"` with `starfield-wide.svg`, `border-b: 1px #46536e`):** `28px`-tall tab pills (`px: 8`, `gap: 8`, `12px` font) showing program icon, truncated label (up to `170px`), live status indicator, and active close button, plus `28×28` `+` new-tab button and custom SVG window controls (`win-min.svg`, `win-max.svg`/`win-restore.svg`, `win-close.svg`).
  - **Work Body (`padding: 8`, `gap: 8`):**
    - **Main Terminal/Agent Pane (`main`):** Headerless (`lone: true`), `#0b1018` background, `2px` `#48546d` unfocused border, `2px` `#39e6f6` focus border, `4px` radius, `8px` split gap.
    - **Side Inspector (`panel`, `368px`, `min: 280`, `max: 900`, hidden by default):** Stack holding `files` and `changes`.
    - **Right Cable Rail (`cable-rail`, `16px`, `bg: "#171c28"`, `border-l: 1px #39445c`):** Full-height `cable-rail.svg` conduit strip.
  - **Command Deck (`status`, `48px`, `bg: "#1d2333"`, `border-t: 1px #4e5b78`, `11px` muted text):** Left machine/branch/agent-count pill (`32px` tall, `#121723`), centered `36px` console module with 5 `24×24` custom SVG buttons (New tab, Toggle Files, Toggle Changes, Next agent, Command palette), 6 pulsing LEDs, and `12px` bold green `HH:MM` clock (`#52ff9b`), plus a right-hand palette shortcut chip (`28px` tall).

## How it behaves

- **Tab & Space Status Feedback:**
  - Active tab pills use `#1a263b` fill, `#462a61` base border, and a `#c96ef5` border pulsing at `1150ms`.
  - Non-active `working` tabs mirror the control panel cyan (`#141d2c` fill, `#1a384a` base border, `#39e6f6` pulsing border at `1150ms`) with a spinning `#39e6f6` spinner.
  - Non-active `blocked` tabs pulse `#ff5470` at `750ms` on `#26151e` with a red status ring; `done` tabs show a `#3ee88b` status ring; `idle` tabs pulse `#4a5b7d` softly at `1850ms` on `#151b29`.
  - Active spaces in `starship-spaces` pulse `#c96ef5` border (`1150ms`), while `working` agents pulse `#39e6f6` with a spinner and `blocked` agents pulse `#ff5470`.
- **Sidebar Folding & Clamping:**
  - Clicking `#star-sidebar-toggle` saves the expanded width to `shared("sidebar.width")`, flips `shared("sidebar.collapsed")`, and calls `layout.set` with `size.px`, `min`, and `max` updated to `44 / 44 / 44` (`76` on macOS) when folded, or restored width / `272` / `480` when unfolded.
  - All folded rail buttons (`#star-sidebar-toggle`, `#space-new`, `compact()` space squares, `#star-settings`, `#star-machine`) render as uniform `28×28` squares centered in the `44px` rail.
- **Interactions & Refresh:**
  - Scrolling over tabs switches tabs (`tab.prev` / `tab.next`); dragging reorders (`tab.move`); double-clicking renames (`tab.rename`); right-clicking opens the `menu` popup.
  - Clicking console deck buttons runs `tab.new`, toggles `panel` between `files` and `changes` (`layout.show` / `layout.hide` / `layout.select`), focuses `agent.next`, or opens `app.palette`.
  - Status deck clock updates every `15000ms` via `cx.timer.every` when the window is visible.

## Built from

- **Layout:** `layouts/starship.json` (preview thumbnail `layouts/starship.svg`) and theme `themes/starship.json`.
- **Custom Mods:**
  - `mods/starship` (`main.js`, `mod.json`, SVG art in `icons/` and `img/`): switches on `props()?.role` (`brand`, `telemetry-bottom`, `footer`, `rail`, `status`). Note: `renderTelemetryTop()` is also defined in `main.js` (polling `powershell` + `typeperf` on Windows) for optional `telemetry-top` placement, though the shipped `starship.json` node tree mounts `telemetry-bottom` which uses vector animations only.
  - `mods/starship-spaces` (`main.js`, `mod.json`, cloned from `spaces`): space/machine/agent tree, `RAIL_CELL = 28`, uniform `28×28` folded rail cells.
  - `mods/starship-tabs` (`main.js`, `mod.json`, `win-close.svg`, `win-max.svg`, `win-min.svg`, `win-plus.svg`, `win-restore.svg`, cloned from `tabs`): starfield tab bar and status-matched tab borders.
- **Shipped Mods & Assets Used:** `files`, `changes`, `menu`, `new-menu`, `picker`, `machine-add`, `mods/workspace-chrome/*.svg`, `mods/pane/close.svg`.
- **Herdr Commands Called:** `layout.set`, `layout.show`, `layout.hide`, `layout.select`, `space.select`, `space.new`, `space.rename`, `space.toggle`, `tab.new`, `tab.select`, `tab.next`, `tab.prev`, `tab.move`, `tab.rename`, `tab.close`, `agent.focus`, `agent.next`, `pane.focus`, `pane.toggle_zoom`, `app.settings`, `app.palette`, `mod.open`, `window.minimize`, `window.maximize`, `window.close`.

## Watch out

- `mods/starship-tabs` and `mods/starship-spaces` reference artwork inside `mods/starship/img/` (`starfield-wide.svg`) and `mods/starship-tabs/win-*.svg`, plus shipped icons in `mods/workspace-chrome/` and `mods/pane/close.svg`; renaming any mod directory requires updating those SVG paths in `main.js` and `layouts/starship.json`.
- `layouts/starship.json` uses `"titlebar": "none"`, `"traffic_lights": [12, 16]`, and `"resizable": false` on `sidebar` so sidebar width toggles cleanly between the locked `44px` folded rail and `272px` unfolded panel.
- When live state saves back to `layouts/starship.json`, a collapsed window updates `sidebar.size.px` to `44`; keep `272` (`min: 272, max: 480`) in distributed copies so fresh installs open unfolded.

## Done when

1. `herdr-app check` passes with zero errors on `mods/starship`, `mods/starship-spaces`, and `mods/starship-tabs`.
2. `herdr-app do layout.switch '{"name":"starship"}'` switches to `starship`, `herdr-app status` reports `"layout": "starship"` and `"errors": []`.
3. Toggling `#star-sidebar-toggle` switches cleanly between the `272px` unfolded cockpit sidebar and `44px` folded rail where every rail icon renders as a `28×28` square.
4. Running an agent in a non-active tab displays the cyan (`#39e6f6`) pulsing border and spinner on its tab pill, matching the control panel indicator.
