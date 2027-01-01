"use client";

import { useEffect } from "react";
import { CalendarRange, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { describeSpan, filtersToSearch, publishFilterSearch, RANGE_LABELS, useFilters, type FilterKey } from "@/core/filters";
import { PAGE_LABELS } from "@/core/labels";
import { useApi } from "@/core/use-api";

type Facets = { facets?: { countries?: { countryCode: string; country: string }[] } };
const USER_TYPES = { all: "Tous les visiteurs", verified: "Vérifiés (OTP)", guest: "Invités" };
const PAGES = { all: "Toutes les pages", ...PAGE_LABELS };

/** Keeps the sidebar links in sync with the URL filters, on every screen (even without a filter bar). */
export function FilterSync() {
  const { filters } = useFilters();
  useEffect(() => publishFilterSearch(filtersToSearch(filters)), [filters]);
  return null;
}

/** The global filter bar: period + the segments the current screen declares. */
export function FilterBar({ keys }: { keys: FilterKey[] }) {
  const { filters, dates, set, reset, isDefault } = useFilters();
  const facets = useApi<Facets>(keys.includes("country") ? "admin/analytics" : null);
  const countries: Record<string, string> = Object.fromEntries([["all", "Tous les pays"], ...(facets.data?.facets?.countries ?? []).map((c) => [c.countryCode, c.country])]);

  return (
    <search className="filter-bar" aria-label="Filtres globaux">
      <CalendarRange className="filter-bar__icon" aria-hidden />
      {keys.includes("date") ? (
        <>
          <Select value={filters.range} onValueChange={(v) => set({ range: v as keyof typeof RANGE_LABELS })} items={RANGE_LABELS}>
            <SelectTrigger size="sm" className="filter-bar__range" aria-label="Période"><SelectValue /></SelectTrigger>
            <SelectContent>{Object.entries(RANGE_LABELS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
          </Select>
          {filters.range === "custom" ? (
            <>
              <Input type="date" className="filter-bar__date" aria-label="Du" value={dates?.from ?? ""} max={dates?.to} onChange={(e) => set({ from: e.target.value })} />
              <Input type="date" className="filter-bar__date" aria-label="Au" value={dates?.to ?? ""} min={dates?.from} onChange={(e) => set({ to: e.target.value })} />
            </>
          ) : null}
        </>
      ) : null}
      {keys.includes("country") ? (
        <Select value={filters.country} onValueChange={(v) => set({ country: String(v) })} items={countries}>
          <SelectTrigger size="sm" className="filter-bar__segment" aria-label="Pays"><SelectValue /></SelectTrigger>
          <SelectContent>{Object.entries(countries).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
        </Select>
      ) : null}
      {keys.includes("page") ? (
        <Select value={filters.page} onValueChange={(v) => set({ page: String(v) })} items={PAGES}>
          <SelectTrigger size="sm" className="filter-bar__segment" aria-label="Page"><SelectValue /></SelectTrigger>
          <SelectContent>{Object.entries(PAGES).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
        </Select>
      ) : null}
      {keys.includes("userType") ? (
        <Select value={filters.userType} onValueChange={(v) => set({ userType: String(v) })} items={USER_TYPES}>
          <SelectTrigger size="sm" className="filter-bar__segment" aria-label="Type de visiteur"><SelectValue /></SelectTrigger>
          <SelectContent>{Object.entries(USER_TYPES).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
        </Select>
      ) : null}
      {!isDefault ? <Button variant="ghost" size="sm" onClick={reset}><RotateCcw data-icon="inline-start" /> Réinitialiser</Button> : null}
      <span className="filter-bar__span" aria-live="polite">{describeSpan(filters, dates)}</span>
    </search>
  );
}
