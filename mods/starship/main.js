import { View, div, svg, image, PathBuilder } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import {
  spaces, agents, theme, run, props, window as appWindow,
  shared, setShared, updates, layout, keys, checking, exec,
} from "herdr";

function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
  return null;
}

const narrow = () => (find(layout(), "sidebar")?.size?.px ?? Infinity) < 160;

const RAIL_WIDTH = () => (appWindow()?.platform === "macos" ? 76 : 44);
const MIN_EXPANDED = 272;
const MAX_EXPANDED = 480;

function toggleSidebar() {
  const cur = JSON.parse(JSON.stringify(layout() ?? {}));
  const sb = find(cur, "sidebar");
  if (!sb) return;
  const isCollapsed = (sb.size?.px ?? Infinity) < 160;
  const railW = RAIL_WIDTH();
  if (!isCollapsed) setShared("sidebar.width", Math.max(MIN_EXPANDED, sb.size?.px ?? MIN_EXPANDED));
  const nextCollapsed = !isCollapsed;
  setShared("sidebar.collapsed", nextCollapsed);
  sb.size = { px: nextCollapsed ? railW : Math.max(MIN_EXPANDED, shared("sidebar.width") ?? MIN_EXPANDED) };
  sb.min = nextCollapsed ? railW : MIN_EXPANDED;
  sb.max = nextCollapsed ? railW : MAX_EXPANDED;
  run("layout.set", { layout: cur });
}

function rivets(el) {
  return el
    .child(div().size(4).bg("#5c6a88").absolute().top(4).left(4))
    .child(div().size(4).bg("#5c6a88").absolute().top(4).right(4))
    .child(div().size(4).bg("#5c6a88").absolute().bottom(4).left(4))
    .child(div().size(4).bg("#5c6a88").absolute().bottom(4).right(4));
}

function nowHHMM() {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export default class Starship extends View {
  init(_props, cx) {
    this.hovered = false;
    this.cpu = null;
    this.ram = null;
    this.ramDetail = null;
    this.totalRamMb = null;
    this.pollingSys = false;
    if (!checking() && props()?.role === "status") {
      cx.timer.every(15000, (cx) => {
        if (appWindow()?.visible !== false) cx.notify();
      });
    }
    if (!checking() && props()?.role === "telemetry-top") {
      this.pollSystem(cx);
      cx.timer.every(3000, (cx) => {
        if (appWindow()?.visible !== false) this.pollSystem(cx);
      });
    }
  }

  pollSystem(cx) {
    if (this.pollingSys) return;
    this.pollingSys = true;
    cx.spawn(async (cx) => {
      try {
        const plat = appWindow()?.platform;
        if (plat === "windows") {
          if (!this.totalRamMb) {
            const memRes = await exec("powershell", [
              "-NoProfile",
              "-Command",
              "[math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / 1MB)",
            ]);
            const mb = parseInt((memRes.stdout ?? "").trim(), 10);
            if (Number.isFinite(mb) && mb > 0) this.totalRamMb = mb;
          }
          const res = await exec("typeperf", [
            "\\Processor Information(_Total)\\% Processor Time",
            "\\Memory\\Available MBytes",
            "-sc",
            "1",
          ]);
          const lines = (res.stdout ?? "").trim().split(/\r?\n/);
          const dataLine = [...lines].reverse().find((l) => l.startsWith('"') && !l.includes("PDH-CSV"));
          if (dataLine) {
            const parts = dataLine.match(/"([^"]*)"/g)?.map((s) => s.slice(1, -1)) ?? [];
            const cpu = Number(parts[1]);
            const availMb = Number(parts[2]);
            if (Number.isFinite(cpu)) {
              this.cpu = Math.max(0, Math.min(100, Math.round(cpu)));
            }
            if (Number.isFinite(availMb) && this.totalRamMb) {
              const usedMb = Math.max(0, this.totalRamMb - availMb);
              this.ram = Math.max(0, Math.min(100, Math.round((usedMb / this.totalRamMb) * 100)));
              this.ramDetail = `${(usedMb / 1024).toFixed(1)} / ${(this.totalRamMb / 1024).toFixed(1)} GB`;
            }
          }
        }
        cx.notify();
      } catch {
        // Keep last valid sample on transient exec failure.
      } finally {
        this.pollingSys = false;
      }
    });
  }

  speedoGauge(id, label, pct, dialImg, baseColor, tip) {
    const val = pct == null ? null : Math.max(0, Math.min(100, pct));
    const rad = ((135 + ((val ?? 0) / 100) * 270) * Math.PI) / 180;
    const nx = (50 + Math.cos(rad) * 23).toFixed(2);
    const ny = (42.86 + Math.sin(rad) * 24.3).toFixed(2);
    const needleColor = val == null ? "#5f6e8a" : val >= 85 ? "#ff5470" : val >= 60 ? "#f2c14e" : baseColor;
    const needle = PathBuilder.stroke(2.2).move_to("50%", "42.86%").line_to(`${nx}%`, `${ny}%`).build();
    return div()
      .id(id)
      .relative()
      .w(72)
      .h(68)
      .flex_none()
      .tooltip(tip)
      .child(image(dialImg).w(72).h(68).absolute().inset_0())
      .child(window.paint_path(needle, needleColor).absolute().inset_0())
      .child(div().size(4).rounded_full().bg("#b4c4de").border(1).border_color("#232938").absolute().top(28).left(34))
      .child(
        h_flex()
          .absolute()
          .top(36)
          .left(0)
          .right(0)
          .justify_center()
          .child(div().text_size(10).font_bold().text_color("#8fa0bc").child(label)),
      )
      .child(
        h_flex()
          .absolute()
          .bottom(4)
          .left(12)
          .w(48)
          .h(12)
          .items_center()
          .justify_center()
          .child(div().text_size(10).font_bold().text_color(needleColor).child(val == null ? "--%" : `${val}%`)),
      );
  }

  chromeButton(id, child, action, tip) {
    const t = theme();
    const el = div()
      .id(id)
      .size(28)
      .flex_none()
      .flex()
      .items_center()
      .justify_center()
      .rounded(4)
      .bg("#202738")
      .border(1)
      .border_color("#3d4862")
      .text_color(t.muted)
      .cursor_pointer()
      .hover((s) => s.bg("#2c364f").border_color(t.accent).text_color(t.foreground))
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_click(action)
      .child(child);
    return tip ? el.tooltip(tip) : el;
  }

  renderBrand() {
    const t = theme();
    const collapsed = narrow();
    return h_flex()
      .size_full()
      .bg("#1b2130")
      .border_b(1)
      .border_color("#46536e")
      .pl(collapsed ? 0 : 12)
      .pr(collapsed ? 0 : 8)
      .gap(8)
      .items_center()
      .when(collapsed, (el) => el.justify_center())
      .when(appWindow()?.platform === "macos" && !appWindow()?.fullscreen && !collapsed, (el) => el.pl(76))
      .when(!collapsed, (el) =>
        el
          .child(
            h_flex()
              .flex_1()
              .gap(8)
              .items_center()
              .child(div().font_bold().text_size(16).text_color("#e8f1ff").child("Herdr"))
              .child(
                div()
                  .h(20)
                  .px(8)
                  .flex()
                  .items_center()
                  .rounded(4)
                  .bg("#142436")
                  .border(1)
                  .border_color("#39e6f666")
                  .text_size(10)
                  .font_bold()
                  .text_color("#39e6f6")
                  .child("SPACESHIP"),
              ),
          )
          .child(
            this.chromeButton(
              "star-search",
              svg("mods/workspace-chrome/search.svg").size(16),
              () => run("mod.open", { name: "picker" }),
              "Search spaces & tabs",
            ),
          ),
      )
      .when(!(collapsed && appWindow()?.platform === "macos"), (el) =>
        el.child(
          this.chromeButton(
            "star-sidebar-toggle",
            svg("mods/workspace-chrome/sidebar.svg").size(16),
            toggleSidebar,
            "Toggle sidebar",
          ),
        ),
      );
  }

  renderTelemetryTop() {
    const t = theme();
    if (narrow()) return div().size_full().bg(t.chrome);
    const list = agents();
    const working = list.some((a) => a.status === "working");
    const blocked = list.some((a) => a.status === "blocked");
    return v_flex()
      .size_full()
      .bg("#1a202e")
      .border_t(1)
      .border_b(1)
      .border_color("#46536e")
      .p(4)
      .child(
        rivets(
          v_flex()
            .relative()
            .size_full()
            .overflow_hidden()
            .rounded(4)
            .border(1)
            .border_color("#53617e")
            .bg("#090c16"),
        )
          .child(image("mods/starship/img/starfield-panel.svg").size_full().absolute().inset_0())
          .child(
            h_flex()
              .relative()
              .w_full()
              .h(16)
              .px(8)
              .items_center()
              .justify_between()
              .bg("#192030d8")
              .border_b(1)
              .border_color("#39445c")
              .child(div().text_size(10).font_semibold().text_color("#7ce8ff").child("BRIDGE TELEMETRY"))
              .child(
                h_flex()
                  .gap(4)
                  .items_center()
                  .child(
                    div()
                      .size(4)
                      .rounded(4)
                      .bg(blocked ? "#ff5470" : "#2e394f")
                      .when(blocked, (el) => el.loop("opacity", { from: 0.3, to: 1, period: 700 })),
                  )
                  .child(
                    div()
                      .size(4)
                      .rounded(4)
                      .bg(working ? "#39e6f6" : "#3ee88b")
                      .when(working, (el) => el.loop("opacity", { from: 0.35, to: 1, period: 1100 })),
                  ),
              ),
          )
          .child(
            h_flex()
              .relative()
              .flex_1()
              .px(8)
              .gap(8)
              .items_center()
              .justify_between()
              .child(
                this.speedoGauge(
                  "gauge-cpu",
                  "CPU",
                  this.cpu,
                  "mods/starship/img/speedo-cpu.svg",
                  "#39e6f6",
                  this.cpu == null ? "CPU load: sampling..." : `CPU load: ${this.cpu}%`,
                ),
              )
              .child(
                this.speedoGauge(
                  "gauge-ram",
                  "RAM",
                  this.ram,
                  "mods/starship/img/speedo-ram.svg",
                  "#3ee88b",
                  this.ram == null ? "RAM usage: sampling..." : `RAM usage: ${this.ram}% (${this.ramDetail ?? ""})`,
                ),
              )
              .child(
                div()
                  .relative()
                  .w(64)
                  .h(64)
                  .flex_none()
                  .child(image("mods/starship/img/radar-grid.svg").size(64).absolute().inset_0())
                  .child(svg("mods/starship/img/radar-sweep.svg").size(64).absolute().inset_0().text_color("#4dff9b").spin(4000)),
              ),
          ),
      );
  }

  renderTelemetryBottom() {
    if (narrow()) return div().size_full().bg("#111622");
    const working = agents().some((a) => a.status === "working");

    const rocker = (topOn, topCol, botCol, period) =>
      v_flex()
        .w(12)
        .h(20)
        .p(2)
        .bg("#10141e")
        .border(1)
        .border_color("#2e384e")
        .child(
          div()
            .w_full()
            .h(8)
            .bg(topCol)
            .when(topOn, (el) => el.loop("opacity", { from: 0.2, to: 1, period })),
        )
        .child(
          div()
            .w_full()
            .h(8)
            .bg(botCol)
            .when(!topOn, (el) => el.loop("opacity", { from: 0.2, to: 1, period })),
        );

    const cable = (col, period) =>
      div()
        .w(4)
        .h_full()
        .bg(col)
        .loop("opacity", { from: 0.35, to: 1, period });

    return v_flex()
      .size_full()
      .bg("#1a202e")
      .border_t(1)
      .border_color("#46536e")
      .p(4)
      .child(
        div()
          .relative()
          .size_full()
          .overflow_hidden()
          .rounded(4)
          .border(1)
          .border_color("#53617e")
          .bg("#090c16")
          .child(image("mods/starship/img/starfield-panel.svg").size_full().absolute().inset_0())
          // Bulkhead deck across the bottom 44px
          .child(
            h_flex()
              .absolute()
              .bottom(0)
              .left(0)
              .right(0)
              .h(44)
              .px(4)
              .gap(4)
              .items_center()
              .bg("#232836")
              .border_t(1)
              .border_color("#505c76")
              // Left switch module
              .child(
                rivets(
                  h_flex()
                    .relative()
                    .w(116)
                    .h(36)
                    .px(12)
                    .gap(8)
                    .items_center()
                    .bg("#1c2130")
                    .border(1)
                    .border_color("#364159"),
                )
                  .child(
                    h_flex()
                      .gap(4)
                      .items_center()
                      .child(rocker(true, "#ff5470", "#7c1f30", 1100))
                      .child(rocker(true, "#3ee88b", "#185d38", 1500))
                      .child(rocker(false, "#4d5a76", "#39e6f6", 950)),
                  )
                  .child(
                    v_flex()
                      .gap(4)
                      .child(
                        h_flex()
                          .gap(4)
                          .child(div().size(8).bg("#ff5470").loop("opacity", { from: 0.15, to: 1, period: 750 }))
                          .child(div().size(8).bg("#f2c14e").loop("opacity", { from: 0.2, to: 1, period: 1350 })),
                      )
                      .child(
                        h_flex()
                          .gap(4)
                          .items_center()
                          .child(
                            div()
                              .size(4)
                              .rounded(4)
                              .bg(working ? "#39e6f6" : "#3ee88b")
                              .loop("opacity", { from: 0.2, to: 1, period: 1650 }),
                          )
                          .child(
                            div()
                              .size(4)
                              .rounded(4)
                              .bg("#f2c14e")
                              .loop("opacity", { from: 0.2, to: 1, period: 2050 }),
                          )
                          .child(div().w(8).h(4).bg("#3a455d")),
                      ),
                  ),
              )
              // Middle vent plate
              .child(
                rivets(
                  v_flex()
                    .relative()
                    .flex_1()
                    .h(36)
                    .px(12)
                    .gap(4)
                    .justify_center()
                    .bg("#1f2433")
                    .border(1)
                    .border_color("#364159"),
                )
                  .child(div().w_full().h(2).bg("#394359"))
                  .child(div().w_full().h(2).bg("#394359"))
                  .child(div().w_full().h(2).bg("#141824")),
              )
              .child(div().w(40)),
          )
          // Right vertical blinking cable bundle (full height)
          .child(
            v_flex()
              .relative()
              .w(36)
              .h_full()
              .absolute()
              .top(0)
              .right(4)
              .bg("#181d2b")
              .child(
                h_flex()
                  .size_full()
                  .px(4)
                  .gap(4)
                  .child(cable("#39e6f6", 1200))
                  .child(cable("#f2c14e", 1600))
                  .child(cable("#c96ef5", 1950))
                  .child(cable("#ff5470", 1400)),
              )
              .child(div().w_full().h(4).bg("#3f4a62").border_t(1).border_b(1).border_color("#5c6b8a").absolute().top(12).left(0))
              .child(div().w_full().h(4).bg("#3f4a62").border_t(1).border_b(1).border_color("#5c6b8a").absolute().bottom(12).left(0)),
          ),
      );
  }

  renderFooter() {
    const t = theme();
    const collapsed = narrow();
    const row = (id, icon, label, dim, action) =>
      h_flex()
        .id(id)
        .h(28)
        .px(8)
        .gap(8)
        .items_center()
        .rounded(4)
        .bg("#161c29")
        .border(1)
        .border_color("#313b52")
        .when(collapsed, (el) => el.relative().w(28).px(0).justify_center().tooltip(label))
        .text_color(dim ? t.dim : t.muted)
        .hover((s) => s.bg("#232b3e").border_color(t.accent).text_color(t.foreground))
        .cursor_pointer()
        .on_click(action)
        .child(svg(`mods/workspace-chrome/${icon}.svg`).size(16))
        .when(!collapsed, (el) => el.child(label));
    const ready = div().size(8).rounded_full().bg(t.accent);
    return v_flex()
      .size_full()
      .bg("#1a202e")
      .border_t(1)
      .border_color("#46536e")
      .px(8)
      .py(4)
      .gap(4)
      .text_size(12)
      .when(collapsed, (el) => el.px(0).items_center())
      .child(
        row("star-settings", "settings", "Settings", false, () => run("app.settings")).when(
          Boolean(updates().app.ready),
          (el) => el.child(collapsed ? ready.absolute().top(4).right(4) : ready),
        ),
      )
      .child(row("star-machine", "plus", "Add machine", true, () => run("mod.open", { name: "machine-add" })));
  }

  renderRail() {
    return div()
      .size_full()
      .relative()
      .overflow_hidden()
      .bg("#171c28")
      .border_l(1)
      .border_color("#39445c")
      .child(image("mods/starship/img/cable-rail.svg").size_full());
  }

  paletteHint() {
    const mac = appWindow()?.platform === "macos";
    const mod = { cmd: mac ? "⌘" : "Ctrl+", ctrl: mac ? "⌃" : "Ctrl+", shift: mac ? "⇧" : "Shift+", alt: mac ? "⌥" : "Alt+", option: mac ? "⌥" : "Alt+" };
    const b = keys().find((k) => k.section === "global" && k.action === "app.palette");
    const parts = b && b.keys.endsWith("--") ? [...b.keys.slice(0, -2).split("-"), "-"] : b?.keys.split("-");
    const key = parts && parts.map((p) => mod[p.toLowerCase()] ?? p.toUpperCase()).join("");
    return key ? `${key} commands` : "commands";
  }

  renderStatus() {
    const t = theme();
    const space = spaces().find((s) => s.active);
    const list = agents();
    const needs = list.filter((a) => a.status === "blocked").length;
    const working = list.filter((a) => a.status === "working").length;
    const done = list.filter((a) => a.status === "done").length;

    const root = layout();
    const panel = find(root, "panel");
    const body = find(root, "panel-body");
    const togglePanel = (child) => {
      const on = panel && !panel.hidden && body?.active === child;
      if (on) run("layout.hide", { id: "panel" });
      else {
        run("layout.select", { stack: "panel-body", child });
        run("layout.show", { id: "panel" });
      }
    };

    const consoleBtn = (id, iconFile, tip, action) =>
      div()
        .id(id)
        .size(24)
        .flex_none()
        .flex()
        .items_center()
        .justify_center()
        .rounded(4)
        .bg("#242c3e")
        .border(1)
        .border_color("#475470")
        .cursor_pointer()
        .hover((s) => s.bg("#313c54").border_color("#39e6f6"))
        .tooltip(tip)
        .on_click(action)
        .child(image(`mods/starship/icons/${iconFile}.svg`).size(16));

    const led = (color, period = 1100) =>
      div()
        .size(4)
        .rounded(4)
        .bg(color)
        .loop("opacity", { from: 0.2, to: 1, period });

    return h_flex()
      .size_full()
      .px(8)
      .gap(8)
      .items_center()
      .bg("#1d2333")
      .border_t(1)
      .border_color("#4e5b78")
      .text_size(11)
      .text_color(t.muted)
      .child(
        h_flex()
          .h(32)
          .px(8)
          .gap(8)
          .items_center()
          .rounded(4)
          .bg("#121723")
          .border(1)
          .border_color("#3c4862")
          .child(
            h_flex()
              .gap(8)
              .items_center()
              .child(svg(`mods/workspace-chrome/${space?.machine ? "server" : "monitor"}.svg`).size(12).text_color("#7ce8ff"))
              .child(div().text_color("#dbe4f0").child(space?.machine ?? "This computer")),
          )
          .when(Boolean(space?.branch), (el) =>
            el.child(h_flex().gap(4).items_center().child(svg("mods/workspace-chrome/branch.svg").size(12).text_color(t.dim)).child(space.branch)),
          )
          .child(
            h_flex()
              .gap(4)
              .items_center()
              .child(
                div()
                  .size(8)
                  .rounded(4)
                  .bg(needs > 0 ? "#ff5470" : working > 0 ? "#39e6f6" : "#3ee88b")
                  .loop("opacity", { from: 0.25, to: 1, period: needs > 0 ? 750 : 1150 }),
              )
              .child(`${list.length} ${list.length === 1 ? "agent" : "agents"}`)
              .when(needs > 0, (el) => el.child(div().text_color(t.blocked).child(`· ${needs} need you`))),
          ),
      )
      .child(div().flex_1())
      .child(
        h_flex()
          .h(36)
          .px(8)
          .gap(8)
          .items_center()
          .rounded(4)
          .bg("#121723")
          .border(1)
          .border_color("#4b5876")
          .child(
            h_flex()
              .gap(4)
              .items_center()
              .child(consoleBtn("con-tab", "console-term", "New tab", () => run("tab.new")))
              .child(consoleBtn("con-files", "console-files", "Toggle Files", () => togglePanel("files")))
              .child(consoleBtn("con-changes", "console-changes", "Toggle Changes", () => togglePanel("changes")))
              .child(consoleBtn("con-agents", "console-agents", "Next agent", () => run("agent.next")))
              .child(consoleBtn("con-pal", "console-palette", "Command palette", () => run("app.palette"))),
          )
          .child(div().w(1).h(20).bg("#364159"))
          .child(
            v_flex()
              .gap(4)
              .child(
                h_flex()
                  .gap(4)
                  .child(led("#3ee88b", 950))
                  .child(led(working > 0 ? "#39e6f6" : "#5ca8ff", 1300))
                  .child(led(done > 0 ? "#3ee88b" : "#f2c14e", 1650)),
              )
              .child(
                h_flex()
                  .gap(4)
                  .child(led(needs > 0 ? "#ff5470" : "#c96ef5", needs > 0 ? 750 : 1450))
                  .child(led("#f2c14e", 1150))
                  .child(led("#39e6f6", 1850)),
              ),
          )
          .child(div().w(1).h(20).bg("#364159"))
          .child(div().px(4).text_size(12).font_bold().text_color("#52ff9b").child(nowHHMM())),
      )
      .child(div().flex_1())
      .child(
        div()
          .id("star-palette")
          .h(28)
          .px(8)
          .flex()
          .items_center()
          .rounded(4)
          .bg("#121723")
          .border(1)
          .border_color("#3c4862")
          .text_color(t.muted)
          .cursor_pointer()
          .hover((s) => s.border_color("#39e6f6").text_color(t.foreground))
          .on_click(() => run("app.palette"))
          .child(this.paletteHint()),
      );
  }

  render() {
    switch (props()?.role) {
      case "brand":
        return this.renderBrand();
      case "telemetry-top":
        return this.renderTelemetryTop();
      case "telemetry-bottom":
        return this.renderTelemetryBottom();
      case "footer":
        return this.renderFooter();
      case "rail":
        return this.renderRail();
      case "status":
        return this.renderStatus();
      default:
        return div();
    }
  }
}
