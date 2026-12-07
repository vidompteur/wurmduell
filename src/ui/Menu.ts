import { CONFIG } from "../config";
import type { Account } from "../atproto/Account";
import type { Sound } from "../audio/Sound";
import type { Settings } from "../types";
import { createAccountBox } from "./AccountBox";
import { clear, h } from "./dom";
import { ZOOM_MAX, ZOOM_MIN, saveSettings } from "./settings";
import { locale, t } from "../i18n";

export interface MenuNav {
  newGame(): void;
  ladder(): void;
  settings(): void;
}

const LOGO = `<svg viewBox="0 0 220 110" width="220" height="110" role="img" aria-label="${t('menu.logoAlt')}">
  <path d="M14 92 C40 40, 70 110, 100 68 S160 36, 186 70" fill="none" stroke="#b8607a" stroke-width="26" stroke-linecap="round"/>
  <path d="M14 92 C40 40, 70 110, 100 68 S160 36, 186 70" fill="none" stroke="#f4a6b8" stroke-width="20" stroke-linecap="round"/>
  <circle cx="186" cy="62" r="17" fill="#f4a6b8" stroke="#b8607a" stroke-width="3"/>
  <rect x="170" y="48" width="32" height="8" fill="#ff5d6c"/>
  <circle cx="181" cy="63" r="6" fill="#fff"/><circle cx="194" cy="63" r="5.5" fill="#fff"/>
  <circle cx="183" cy="64" r="2.6" fill="#1b1b2b"/><circle cx="196" cy="64" r="2.4" fill="#1b1b2b"/>
  <rect x="196" y="78" width="34" height="9" rx="2" fill="#4b5a45" transform="rotate(-20 196 78)"/>
</svg>`;

/** Link auf eine feste https-Adresse (neuer Tab, ohne Verbindung zum Spiel); ohne gültige Adresse entfällt er. */
function link(text: string, url: string): HTMLElement | null {
  if (!url.startsWith("https://")) return null;
  const a = h("a", { text });
  a.setAttribute("href", url);
  a.setAttribute("target", "_blank");
  a.setAttribute("rel", "noopener noreferrer");
  return a;
}

function aboutBox(): HTMLElement {
  const links = [
    link(t("menu.about.source"), CONFIG.about.sourceUrl),
    link(t("menu.about.atproto"), CONFIG.about.atprotoUrl),
    link(t("menu.about.host"), CONFIG.about.hostUrl),
  ].filter((a): a is HTMLElement => a !== null);
  const box = h("div", { class: "about" }, h("p", { class: "muted small", text: t("menu.about") }));
  if (links.length > 0) {
    const row = h("p", { class: "muted small about-links" });
    links.forEach((a, i) => row.append(...(i > 0 ? [" · ", a] : [a])));
    box.append(row);
  }
  return box;
}

export function renderMenu(root: HTMLElement, nav: MenuNav, account: Account): () => void {
  const accountBox = createAccountBox(account);
  const logo = h("div", { class: "logo" });
  logo.innerHTML = LOGO;
  const btn = (text: string, onclick: () => void, primary = false): HTMLButtonElement =>
    h("button", { class: primary ? "btn btn-primary btn-xl" : "btn btn-xl", type: "button", text, onclick });

  root.append(
    h(
      "section",
      { class: "panel menu" },
      logo,
      h("h1", { text: t("app.title") }),
      h("p", { class: "muted", text: t("menu.tagline") }),
      h(
        "div",
        { class: "stack" },
        btn(t("menu.newGame"), nav.newGame, true),
        btn(t("menu.ladder"), nav.ladder),
        btn(t("menu.settings"), nav.settings),
      ),
      accountBox.el,
      aboutBox(),
    ),
  );
  return () => {
    accountBox.dispose();
    clear(root);
  };
}

export function renderSettings(root: HTMLElement, settings: Settings, sound: Sound, onBack: () => void): () => void {
  const volumeValue = h("span", { class: "muted", text: `${Math.round(settings.volume * 100)} %` });
  const sync = (): void => {
    saveSettings(settings);
    sound.applyVolume();
  };

  const enabled = h("input", { type: "checkbox", checked: settings.soundEnabled, id: "set-sound" });
  enabled.addEventListener("change", () => {
    settings.soundEnabled = enabled.checked;
    sync();
    sound.unlock();
    sound.uiClick();
  });
  const volume = h("input", { type: "range", min: "0", max: "100", step: "5", value: String(Math.round(settings.volume * 100)), id: "set-volume" });
  volume.addEventListener("input", () => {
    settings.volume = Number(volume.value) / 100;
    volumeValue.textContent = `${volume.value} %`;
    sync();
  });
  volume.addEventListener("change", () => {
    sound.unlock();
    sound.uiClick();
  });

  const fmtZoom = (z: number): string => `${z.toLocaleString(locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 })}×`;
  const zoomValue = h("span", { class: "muted", text: fmtZoom(settings.zoom) });
  const zoom = h("input", {
    type: "range",
    min: String(ZOOM_MIN),
    max: String(ZOOM_MAX),
    step: String(CONFIG.view.zoomSliderStep),
    value: String(settings.zoom),
    id: "set-zoom",
  });
  zoom.addEventListener("input", () => {
    settings.zoom = Number(zoom.value);
    zoomValue.textContent = fmtZoom(settings.zoom);
    saveSettings(settings);
  });

  const legend = h("input", { type: "checkbox", checked: settings.showLegend, id: "set-legend" });
  legend.addEventListener("change", () => {
    settings.showLegend = legend.checked;
    saveSettings(settings);
  });

  const theme = h(
    "select",
    { id: "set-theme", class: "input" },
    h("option", { value: "classic", text: t("settings.theme.classic") }),
    h("option", { value: "christmas", text: t("settings.theme.christmas") }),
  );
  theme.value = settings.theme;
  theme.addEventListener("change", () => {
    settings.theme = theme.value === "christmas" ? "christmas" : "classic";
    document.documentElement.dataset.theme = settings.theme;
    saveSettings(settings);
  });

  root.append(
    h(
      "section",
      { class: "panel" },
      h("h2", { text: t("settings.title") }),
      h(
        "div",
        { class: "field" },
        h("label", { htmlFor: "set-zoom", text: t("settings.zoom") }),
        zoom,
        zoomValue,
        h("span", { class: "muted small", text: t("settings.zoomHint") }),
      ),
      h("div", { class: "field check" }, legend, h("label", { htmlFor: "set-legend", text: t("settings.legend") })),
      h("div", { class: "field" }, h("label", { htmlFor: "set-theme", text: t("settings.theme") }), theme),
      h("div", { class: "field check" }, enabled, h("label", { htmlFor: "set-sound", text: t("settings.sound") })),
      h("div", { class: "field" }, h("label", { htmlFor: "set-volume", text: t("settings.volume") }), volume, volumeValue),
      h("div", { class: "row" }, h("button", { class: "btn", type: "button", text: t("common.backToMenu"), onclick: onBack })),
    ),
  );
  return () => clear(root);
}
