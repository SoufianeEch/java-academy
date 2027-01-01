/**
 * Platform appearance set in the admin console (palette, code font, radius), applied with the same rules and
 * localStorage keys as js/core/env.js on the old pages, so both sites stay in step:
 *  - radius always follows the admin default;
 *  - palette and code font follow the admin unless the student customised them, except when the admin enforces
 *    them or pushes a new version (updatedAt changed).
 */
import { platformConfig } from "./api";

const RADIUS: Record<string, [string, string, string, string]> = {
  sharp: ["0px", "0px", "0px", "0px"],
  compact: ["2px", "3px", "5px", "8px"],
  soft: ["4px", "6px", "10px", "16px"],
  round: ["8px", "12px", "20px", "32px"],
  xl: ["12px", "18px", "30px", "48px"],
};
const LIGHT = new Set(["daylight", "cahier", "sage", "mist", "blush", "chalk", "honey", "lilac", "coral", "orchid", "latte", "mint", "cyberlight", "sunset"]);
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

export async function applyAppearance(): Promise<void> {
  const cfg = (await platformConfig())?.appearance;
  if (!cfg || typeof cfg !== "object") return;
  const root = document.documentElement;

  const radKey = RADIUS[cfg.defaultRadius ?? ""] ? (cfg.defaultRadius as string) : "compact";
  root.dataset.radius = radKey;
  ["xs", "sm", "md", "lg"].forEach((k, i) => root.style.setProperty(`--radius-${k}`, RADIUS[radKey][i]));

  const serverVer = cfg.updatedAt ? String(cfg.updatedAt) : "";
  const userCustomized = get("academy:appearance:user-custom") === "1";
  const newAdminPush = Boolean(serverVer && serverVer !== (get("academy:appearance:applied-server-version") || ""));
  set("academy:platform-appearance:v1", JSON.stringify(cfg));
  if (userCustomized && !cfg.enforceGlobal && !newAdminPush) return;

  const pal = cfg.defaultPalette || "";
  const mono = cfg.defaultMonoFont && MONO[cfg.defaultMonoFont] ? cfg.defaultMonoFont : "";
  let pref: Record<string, string> = {};
  try { pref = JSON.parse(get("academy:appearance:v1") || "{}") || {}; } catch { pref = {}; }
  if (pal) {
    root.dataset.palette = pal;
    root.dataset.theme = LIGHT.has(pal) ? "light" : "dark";
    pref.palette = pal;
    pref.theme = root.dataset.theme;
  }
  if (mono) {
    root.dataset.mono = mono;
    root.style.setProperty("--font-mono", MONO[mono]);
    pref.monoFont = mono;
  }
  set("academy:appearance:v1", JSON.stringify(pref));
  if (serverVer) set("academy:appearance:applied-server-version", serverVer);
  if (newAdminPush) set("academy:appearance:user-custom", "0");
}
