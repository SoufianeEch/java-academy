/**
 * Platform appearance: palette, code font and radius, with the same localStorage keys as js/core/env.js and
 * js/core/app.js on the older pages, so both sites stay in step.
 *
 *  - radius always follows the admin default;
 *  - an admin-enforced palette (enforceGlobal) always wins;
 *  - otherwise a palette the student picked (toggle) wins;
 *  - otherwise the device decides light or dark: the admin default palette is used when it matches, else
 *    daylight / obsidian (the pair the older pages' theme toggle uses).
 */
import { platformConfig, type PlatformConfig } from "./api";

const RADIUS: Record<string, [string, string, string, string]> = {
  sharp: ["0px", "0px", "0px", "0px"],
  compact: ["2px", "3px", "5px", "8px"],
  soft: ["4px", "6px", "10px", "16px"],
  round: ["8px", "12px", "20px", "32px"],
  xl: ["12px", "18px", "30px", "48px"],
};
export const LIGHT = new Set(["daylight", "cahier", "sage", "mist", "blush", "chalk", "honey", "lilac", "coral", "orchid", "latte", "mint", "cyberlight", "sunset"]);
const MONO: Record<string, string> = {
  "ibm-plex": "'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
  "source-code": "'Source Code Pro', ui-monospace, SFMono-Regular, Menlo, monospace",
  "fira-code": "'Fira Code', ui-monospace, SFMono-Regular, Menlo, monospace",
  jetbrains: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
  "basically-a-mono": "'Basically A Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
  "intel-one-mono": "'Intel One Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
};

const get = (k: string) => {
  try { return localStorage.getItem(k); } catch { return null; }
};
const set = (k: string, v: string) => {
  try { localStorage.setItem(k, v); } catch { /* blocked */ }
};
const prefersDark = () => typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches;
const themeOf = (palette: string) => (LIGHT.has(palette) ? "light" : "dark");

function readPref(): Record<string, string> {
  try { return JSON.parse(get("academy:appearance:v1") || "{}") || {}; } catch { return {}; }
}

export function applyPalette(palette: string) {
  const root = document.documentElement;
  root.dataset.palette = palette;
  root.dataset.theme = themeOf(palette);
  window.dispatchEvent(new CustomEvent("learn:theme", { detail: { theme: root.dataset.theme } }));
}

let adminCfg: PlatformConfig["appearance"] = null;

/** Palette the page should show right now, following the rules above. */
function resolvePalette(): string {
  if (adminCfg?.enforceGlobal && adminCfg.defaultPalette) return adminCfg.defaultPalette;
  const pref = readPref();
  if (get("academy:appearance:user-custom") === "1" && pref.palette) return pref.palette;
  const dark = prefersDark();
  const admin = adminCfg?.defaultPalette;
  if (admin && themeOf(admin) === (dark ? "dark" : "light")) return admin;
  return dark ? "obsidian" : "daylight";
}

export function isEnforced(): boolean {
  return Boolean(adminCfg?.enforceGlobal && adminCfg.defaultPalette);
}

/** Theme toggle: the student's explicit choice (same pair and flags as the older pages' toggle). */
export function toggleTheme() {
  if (isEnforced()) return;
  const next = document.documentElement.dataset.theme === "dark" ? "daylight" : "obsidian";
  const pref = readPref();
  pref.palette = next;
  pref.theme = themeOf(next);
  set("academy:appearance:v1", JSON.stringify(pref));
  set("academy:appearance:user-custom", "1");
  if (adminCfg?.updatedAt) set("academy:appearance:applied-server-version", String(adminCfg.updatedAt));
  applyPalette(next);
}

export async function applyAppearance(): Promise<void> {
  const root = document.documentElement;
  const cfg = (await platformConfig())?.appearance ?? null;
  adminCfg = cfg && typeof cfg === "object" ? cfg : null;

  if (adminCfg) {
    const radKey = RADIUS[adminCfg.defaultRadius ?? ""] ? (adminCfg.defaultRadius as string) : "compact";
    root.dataset.radius = radKey;
    ["xs", "sm", "md", "lg"].forEach((k, i) => root.style.setProperty(`--radius-${k}`, RADIUS[radKey][i]));
    const serverVer = adminCfg.updatedAt ? String(adminCfg.updatedAt) : "";
    // A new admin push resets the student's choice, as on the older pages.
    if (serverVer && serverVer !== (get("academy:appearance:applied-server-version") || "")) {
      set("academy:appearance:user-custom", "0");
      set("academy:appearance:applied-server-version", serverVer);
    }
    set("academy:platform-appearance:v1", JSON.stringify(adminCfg));
    const mono = adminCfg.defaultMonoFont && MONO[adminCfg.defaultMonoFont] ? adminCfg.defaultMonoFont : "";
    if (mono && get("academy:appearance:user-custom") !== "1") {
      root.dataset.mono = mono;
      root.style.setProperty("--font-mono", MONO[mono]);
    }
  }
  applyPalette(resolvePalette());

  // Follow the device when the student has not chosen.
  if (typeof matchMedia === "function") {
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
      if (get("academy:appearance:user-custom") !== "1" || isEnforced()) applyPalette(resolvePalette());
    });
  }
}
