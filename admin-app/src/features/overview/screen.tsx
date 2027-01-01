"use client";

import Link from "next/link";
import { Activity, ArrowLeftRight, ArrowRight, CircleCheck, Clock, Eye, Globe2, History, MessageSquareText, Radio, Star, TriangleAlert, Users } from "lucide-react";
import { Columns, Stack } from "@/blocks/layout";
import { Panel } from "@/blocks/panel";
import { RankedBars, Row, RowList } from "@/blocks/row-list";
import { StatCard, StatGrid } from "@/blocks/stat-card";
import { ErrorState, LoadingBlock } from "@/blocks/states";
import { StatusBadge } from "@/blocks/status-badge";
import { TimeSeries } from "@/blocks/time-series";
import type { AlertsResponse, Analytics, AuditResponse, Overview, ReviewsResponse } from "@/core/api-types";
import { describeSpan, inDateSpan, useFilters, withFilters } from "@/core/filters";
import { fmtDuration, fmtNumber, fmtPct, fmtRelative } from "@/core/format";
import { auditAction, COURSE_LABELS, GRANULARITY_LABELS, label, PAGE_LABELS, SEVERITY_LABELS, SEVERITY_TONE } from "@/core/labels";
import { useApi } from "@/core/use-api";
import "./overview.css";

const SERIES = [
  { key: "count", label: "Requêtes", color: "var(--chart-1)" },
  { key: "visitors", label: "Visiteurs", color: "var(--chart-2)" },
];

export default function OverviewScreen() {
  const { filters, dates } = useFilters();
  const ov = useApi<Overview>("admin/overview", { refreshMs: 15000 });
  const an = useApi<Analytics>(withFilters("admin/analytics", filters, dates, ["date", "country", "page", "userType"]), { refreshMs: 30000 });
  const reviews = useApi<ReviewsResponse>("admin/reviews", { refreshMs: 30000 });
  const alerts = useApi<AlertsResponse>("admin/alerts", { refreshMs: 30000 });
  const audit = useApi<AuditResponse>("admin/audit"); // admin only: a 403 hides the panel

  if (ov.loading || an.loading) return <LoadingBlock rows={6} />;
  if (ov.error || !ov.data) return <ErrorState message={ov.error?.message ?? "Données indisponibles."} onRetry={ov.refresh} />;
  if (an.error || !an.data) return <ErrorState message={an.error?.message ?? "Statistiques indisponibles."} onRetry={an.refresh} />;

  const { server, live, blocked } = ov.data;
  const { visitors, traffic, series, granularity, geo } = an.data;
  const failures = traffic.byStatus["4xx"] + traffic.byStatus["5xx"];
  const failureRate = traffic.totalRequests ? (failures / traffic.totalRequests) * 100 : 0;
  const peak = Math.max(0, ...series.map((p) => p.count));
  const periodReviews = (reviews.data?.reviews ?? []).filter((r) => inDateSpan(r.created_at, dates));
  const avg = periodReviews.length ? periodReviews.reduce((s, r) => s + r.rating, 0) / periodReviews.length : 0;
  const recentAudit = audit.error ? null : (audit.data?.entries ?? []).slice(0, 5);
  const alertList = alerts.data?.alerts ?? [];
  const span = describeSpan(filters, dates);

  return (
    <Stack className="overview-screen">
      <StatGrid label="Indicateurs de la période">
        <StatCard icon={Eye} label="Pages vues" value={visitors.pageviews} hint={span} />
        <StatCard icon={Users} label="Visiteurs uniques" value={visitors.uniqueVisitors} hint={span} />
        <StatCard icon={ArrowLeftRight} label="Requêtes" value={traffic.totalRequests} hint={`${fmtPct(failureRate)} en erreur`} tone={failureRate > 5 ? "bad" : undefined} />
        <StatCard icon={Star} label="Avis" value={periodReviews.length} hint={periodReviews.length ? `moyenne ${avg.toFixed(1).replace(".", ",")} / 5` : "aucun sur la période"} />
        <StatCard icon={Radio} label="En ligne" value={live.activeUsers} hint={`sur ${live.windowSec / 60} min · voir`} href="/live" />
        <StatCard icon={Clock} label="Disponibilité" value={fmtDuration(server.uptimeSec)} tone={server.online ? "ok" : "bad"} hint={server.online ? "en ligne" : "hors ligne"} />
      </StatGrid>

      <Columns layout="main-side" stretch>
        <Panel icon={Activity} title="Trafic" description={`${span} · ${GRANULARITY_LABELS[granularity]}`}>
          <TimeSeries label="Trafic sur la période" data={series} series={SERIES} />
          <p className="time-series__meta overview-chart__meta">
            <span>Pic : <span className="time-series__meta-value">{fmtNumber(peak)}</span> requêtes</span>
            <span>Total : <span className="time-series__meta-value">{fmtNumber(traffic.totalRequests)}</span></span>
          </p>
        </Panel>

        <Panel as="aside" icon={TriangleAlert} title="À surveiller" description={alertList.length ? `${alertList.length} alerte(s) active(s)` : "Aucune alerte active"} actions={<Link href="/alerts" className="link-more">Gérer</Link>}>
          <div className="overview-alerts">
            {alertList.length === 0 ? (
              <p className="overview-ok"><CircleCheck className="overview-ok__icon" aria-hidden /> Tout fonctionne normalement.</p>
            ) : (
              <ul className="overview-alerts">
                {alertList.slice(0, 3).map((a) => (
                  <li key={a.id} className="overview-alert">
                    <div className="overview-alert__head"><StatusBadge tone={SEVERITY_TONE[a.severity] ?? "neutral"}>{SEVERITY_LABELS[a.severity] ?? a.severity}</StatusBadge><span className="overview-alert__title">{a.title}</span></div>
                    <p className="overview-alert__detail">{a.detail}</p>
                  </li>
                ))}
              </ul>
            )}
            <div className="overview-system">
              <RowList label="Santé des services">
                <Row label="Java" muted><StatusBadge tone={server.java.ok ? "ok" : "bad"}>{server.java.ok ? server.java.version : "indisponible"}</StatusBadge></Row>
                <Row label="LSP" muted><StatusBadge tone={server.lsp.available ? "ok" : "warn"}>{server.lsp.available ? `${server.lsp.activeSessions}/${server.lsp.maxSessions}` : "indisponible"}</StatusBadge></Row>
                <Row label="SQL" muted><StatusBadge tone="info">{server.sql.engine}</StatusBadge></Row>
                <Row label="Bloqués" muted strong>{fmtNumber(blocked.ips)} IP · {fmtNumber(blocked.emails)} e-mails</Row>
              </RowList>
            </div>
          </div>
        </Panel>
      </Columns>

      <Columns layout="three">
        <Panel icon={MessageSquareText} title="Avis de la période" actions={<Link href="/reviews" className="link-more">Tout voir <ArrowRight className="link-more__icon" aria-hidden /></Link>}>
          {periodReviews.length === 0 ? <p className="row-list__empty">Aucun avis sur la période.</p> : (
            <ul className="overview-reviews">
              {periodReviews.slice(0, 5).map((r) => (
                <li key={r.id}>
                  <Link href={`/reviews?q=${encodeURIComponent(r.message.slice(0, 40))}`} className="overview-review">
                    <span className="overview-review__rating">{r.rating}<Star className="overview-review__star" aria-hidden /></span>
                    <span className="overview-review__text">
                      <span className="overview-review__message">{r.message}</span>
                      <span className="overview-review__meta">{label(COURSE_LABELS, r.course)} · {fmtRelative(r.created_at)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel icon={Eye} title="Pages" description="Requêtes par page sur la période">
          <RankedBars label="Pages" format={fmtNumber} items={Object.entries(traffic.byPage).sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ key: id, label: PAGE_LABELS[id] ?? id, value: n }))} />
        </Panel>

        <Panel icon={Globe2} title="Pays" description="Visiteurs par pays">
          <RankedBars label="Pays" format={fmtNumber} items={geo.countries.slice(0, 6).map((c) => ({ key: c.countryCode, label: c.country, value: c.visitors }))} />
        </Panel>

        {recentAudit ? (
          <Panel icon={History} title="Activité d'administration" actions={<Link href="/audit" className="link-more">Journal <ArrowRight className="link-more__icon" aria-hidden /></Link>}>
            <RowList empty="Aucune action récente." label="Dernières actions">
              {recentAudit.map((e) => (
                <Row key={e.id} label={<>{auditAction(e.action)} <span className="overview-activity__target">{e.target}</span></>}>{fmtRelative(e.ts)}</Row>
              ))}
            </RowList>
          </Panel>
        ) : null}
      </Columns>
    </Stack>
  );
}
