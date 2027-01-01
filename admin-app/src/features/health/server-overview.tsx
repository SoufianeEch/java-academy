"use client";

import { Cpu, Database, Gauge, Power, Server, Sparkles } from "lucide-react";
import { Panel } from "@/blocks/panel";
import { Progress } from "@/components/ui/progress";
import { fmtDuration, fmtNumber } from "@/core/format";
import { cn } from "@/lib/utils";
import type { ServerReport } from "./types";

type Tone = "ok" | "warn" | "bad";

/** One picture of the server: subsystem status, memory split, CPU load, storage. Tolerates older API payloads. */
export function ServerOverview({ report }: { report: ServerReport }) {
  const { process: p, host, power } = report;
  const subs = report.subsystems ?? {};
  const services = report.services ?? [];
  const activeServices = services.filter((s) => s.enabled).length;

  const totalMb = host?.totalMemMb ?? 0;
  const usedMb = totalMb - (host?.freeMemMb ?? 0);
  const appMb = Math.min(p?.rssMb ?? 0, usedMb);
  const pct = (mb: number) => (totalMb ? (mb / totalMb) * 100 : 0);
  const cores = host?.cpus || 1;
  const loads = host?.loadAvg ?? [];

  const tiles: { name: string; value: string; tone: Tone; icon: typeof Power }[] = [
    { name: "Plateforme", value: power?.online === false ? "Hors ligne" : `En ligne · ${fmtDuration(p?.uptimeSec)}`, tone: power?.online === false ? "bad" : "ok", icon: Power },
    { name: "Exécution Java", value: subs.java ? (subs.java.ok ? subs.java.version : "Indisponible") : "Inconnu", tone: subs.java ? (subs.java.ok ? "ok" : "bad") : "warn", icon: Cpu },
    { name: "Serveur de langage", value: subs.lsp ? (subs.lsp.available ? `${subs.lsp.activeSessions}/${subs.lsp.maxSessions} sessions` : "Indisponible") : "Inconnu", tone: subs.lsp ? (subs.lsp.available ? "ok" : "warn") : "warn", icon: Sparkles },
    { name: "Moteur SQL", value: subs.sql?.engine ?? "Inconnu", tone: subs.sql ? "ok" : "warn", icon: Database },
    { name: "Services", value: services.length ? `${activeServices}/${services.length} actifs` : "Inconnu", tone: !services.length ? "warn" : activeServices === services.length ? "ok" : "warn", icon: Server },
  ];

  return (
    <Panel icon={Server} title="Le serveur en un coup d'œil" description={host ? `${cores} processeurs · ${fmtNumber(totalMb)} Mo de mémoire · Node ${p?.nodeVersion ?? "?"}` : undefined}>
      <div className="server-overview">
        <ul className="server-tiles" aria-label="État des composants">
          {tiles.map((t) => (
            <li key={t.name} className={cn("server-tile", `server-tile--${t.tone}`)}>
              <t.icon className="server-tile__icon" aria-hidden />
              <div className="server-tile__text"><div className="server-tile__name">{t.name}</div><div className="server-tile__value">{t.value}</div></div>
            </li>
          ))}
        </ul>

        <div className="server-metrics">
        {host ? (
          <section className="server-section" aria-label="Mémoire de la machine">
            <h3 className="server-section__title"><span>Mémoire</span><span>{host.usedMemPct} % utilisée</span></h3>
            <div className="server-memory" role="img" aria-label={`Learn Academy ${fmtNumber(appMb)} Mo, autres programmes ${fmtNumber(usedMb - appMb)} Mo, libre ${fmtNumber(totalMb - usedMb)} Mo`}>
              <div className="server-memory__part server-memory__part--app" style={{ width: `${pct(appMb)}%` }} />
              <div className="server-memory__part server-memory__part--other" style={{ width: `${pct(usedMb - appMb)}%` }} />
            </div>
            <div className="server-legend">
              <span className="server-legend__item"><span className="server-legend__swatch server-legend__swatch--app" />Learn Academy {fmtNumber(appMb)} Mo</span>
              <span className="server-legend__item"><span className="server-legend__swatch server-legend__swatch--other" />Autres programmes {fmtNumber(usedMb - appMb)} Mo</span>
              <span className="server-legend__item"><span className="server-legend__swatch server-legend__swatch--free" />Libre {fmtNumber(totalMb - usedMb)} Mo</span>
            </div>
          </section>
        ) : null}

        {loads.length ? (
          <section className="server-section" aria-label="Charge processeur">
            <h3 className="server-section__title"><span className="server-section__label"><Gauge className="server-section__icon" aria-hidden /> Charge processeur</span><span>% des {cores} cœurs</span></h3>
            <div className="server-load">
              {["1 min", "5 min", "15 min"].map((label, i) => {
                const v = Math.min(100, Math.round(((loads[i] ?? 0) / cores) * 100));
                return (
                  <div key={label} className="server-load__item">
                    <div className="server-load__label"><span>{label}</span><span className="server-load__value">{v} %</span></div>
                    <Progress value={v} aria-label={`Charge sur ${label}`} />
                  </div>
                );
              })}
            </div>
          </section>
        ) : null}

        </div>

        {report.storageKb ? (
          <p className="server-storage" aria-label="Fichiers de données">
            Données :{" "}
            {Object.entries(report.storageKb).sort((x, y) => y[1] - x[1]).map(([k, kb], i) => (
              <span key={k}>{i ? " · " : ""}{k} <span className="server-storage__value">{kb >= 1024 ? `${(kb / 1024).toFixed(1)} Mo` : `${kb.toFixed(1)} Ko`}</span></span>
            ))}
          </p>
        ) : null}
      </div>
    </Panel>
  );
}
