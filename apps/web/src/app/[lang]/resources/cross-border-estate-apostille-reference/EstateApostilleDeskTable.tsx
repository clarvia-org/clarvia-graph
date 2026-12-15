"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef } from "react";
import { headlineStyle } from "../../data";
import type {
  ApostilleStatus,
  EstateGatekeeper,
  MacroRegion,
} from "@/content/research/post-death-civil-registration-study";

export type EstateCountryDeskRow = {
  countryCode: string;
  countryName: string;
  macroRegion: MacroRegion;
  guideHref: string;
  estateGatekeeper: EstateGatekeeper;
  estateGatekeeperLabel: string;
  apostilleStatus: ApostilleStatus;
  apostilleStatusLabel: string;
  registrationWindowLabel: string;
  primarySourceTitle: string;
  primarySourceUrl: string;
  searchText: string;
};

export type EstateCorridorDeskRow = {
  id: string;
  corridorLabel: string;
  trackLabel: string;
  guideHref: string;
  countryOfDeathCode: string;
  citizenshipCountryCode: string;
  docBridgeLabel: string;
  docBridgeCode: string;
  continuityBridgeLabel: string;
  repatriationBridgeLabel: string;
  compositeScore: number;
  searchText: string;
};

const APOSTILLE_BADGE_CLASS = (status: ApostilleStatus): string => {
  if (status === "in_force_2026") {
    return "bg-emerald-50 text-emerald-800 border-emerald-200";
  }
  if (status === "entering_force_feb_2027") {
    return "bg-amber-50 text-amber-900 border-amber-200";
  }
  return "bg-slate-100 text-slate-800 border-slate-300";
};

const SCORE_PILL_CLASS = (score: number): string => {
  if (score >= 3.0) {
    return "bg-emerald-50 text-emerald-800 border-emerald-200";
  }
  if (score >= 1.5) {
    return "bg-calm-blue-50 text-calm-blue-800 border-calm-blue-200";
  }
  if (score >= 0.5) {
    return "bg-amber-50 text-amber-900 border-amber-200";
  }
  return "bg-slate-100 text-slate-800 border-slate-300";
};

export default function EstateApostilleDeskTable({
  countryRows,
  corridorRows,
  regions,
}: {
  countryRows: readonly EstateCountryDeskRow[];
  corridorRows: readonly EstateCorridorDeskRow[];
  regions: readonly MacroRegion[];
}) {
  const baseId = useId();
  const cHeadingId = `${baseId}-c-heading`;
  const cCaptionId = `${baseId}-c-caption`;
  const cQueryId = `${baseId}-c-query`;
  const cRegionId = `${baseId}-c-region`;
  const cGatekeeperId = `${baseId}-c-gatekeeper`;
  const cApostilleId = `${baseId}-c-apostille`;

  const kHeadingId = `${baseId}-k-heading`;
  const kCaptionId = `${baseId}-k-caption`;
  const kQueryId = `${baseId}-k-query`;
  const kDocId = `${baseId}-k-doc`;

  const cTbodyRef = useRef<HTMLTableSectionElement | null>(null);
  const cQueryRef = useRef<HTMLInputElement | null>(null);
  const cRegionRef = useRef<HTMLSelectElement | null>(null);
  const cGateRef = useRef<HTMLSelectElement | null>(null);
  const cAposRef = useRef<HTMLSelectElement | null>(null);
  const cCountRef = useRef<HTMLSpanElement | null>(null);
  const cEmptyRef = useRef<HTMLParagraphElement | null>(null);
  const cWrapRef = useRef<HTMLDivElement | null>(null);

  const kTbodyRef = useRef<HTMLTableSectionElement | null>(null);
  const kQueryRef = useRef<HTMLInputElement | null>(null);
  const kDocRef = useRef<HTMLSelectElement | null>(null);
  const kCountRef = useRef<HTMLSpanElement | null>(null);
  const kEmptyRef = useRef<HTMLParagraphElement | null>(null);
  const kWrapRef = useRef<HTMLDivElement | null>(null);

  const statusRef = useRef<HTMLParagraphElement | null>(null);
  const lastAnnouncementRef = useRef("");

  const announce = useCallback((message: string) => {
    const status = statusRef.current;
    if (!status) return;
    const text =
      message === lastAnnouncementRef.current ? `${message}\u00A0` : message;
    lastAnnouncementRef.current = text;
    status.textContent = text;
  }, []);

  const applyCountryFilters = useCallback(
    (shouldAnnounce = true) => {
      const tbody = cTbodyRef.current;
      if (!tbody) return;
      const q = (cQueryRef.current?.value ?? "").trim().toLowerCase();
      const region = cRegionRef.current?.value ?? "all";
      const gate = cGateRef.current?.value ?? "all";
      const apos = cAposRef.current?.value ?? "all";

      let visible = 0;
      for (const tr of Array.from(tbody.querySelectorAll("tr"))) {
        const show =
          (!q || (tr.dataset.search ?? "").includes(q)) &&
          (region === "all" || tr.dataset.region === region) &&
          (gate === "all" || tr.dataset.gatekeeper === gate) &&
          (apos === "all" || tr.dataset.apostille === apos);
        tr.hidden = !show;
        if (show) visible += 1;
      }

      if (cCountRef.current) {
        cCountRef.current.textContent = `Showing ${visible} of ${countryRows.length} countries`;
      }
      if (cEmptyRef.current) cEmptyRef.current.hidden = visible > 0;
      if (cWrapRef.current) cWrapRef.current.hidden = visible === 0;
      if (shouldAnnounce) {
        announce(`Showing ${visible} of ${countryRows.length} countries`);
      }
    },
    [announce, countryRows.length],
  );

  const applyCorridorFilters = useCallback(
    (shouldAnnounce = true) => {
      const tbody = kTbodyRef.current;
      if (!tbody) return;
      const q = (kQueryRef.current?.value ?? "").trim().toLowerCase();
      const doc = kDocRef.current?.value ?? "all";

      let visible = 0;
      for (const tr of Array.from(tbody.querySelectorAll("tr"))) {
        const show =
          (!q || (tr.dataset.search ?? "").includes(q)) &&
          (doc === "all" || tr.dataset.doc === doc);
        tr.hidden = !show;
        if (show) visible += 1;
      }

      if (kCountRef.current) {
        kCountRef.current.textContent = `Showing ${visible} of ${corridorRows.length} corridors`;
      }
      if (kEmptyRef.current) kEmptyRef.current.hidden = visible > 0;
      if (kWrapRef.current) kWrapRef.current.hidden = visible === 0;
      if (shouldAnnounce) {
        announce(`Showing ${visible} of ${corridorRows.length} bilateral corridors`);
      }
    },
    [announce, corridorRows.length],
  );

  useEffect(() => {
    applyCountryFilters(false);
    applyCorridorFilters(false);
  }, [applyCountryFilters, applyCorridorFilters]);

  return (
    <div className="space-y-12 mb-12">
      <p ref={statusRef} aria-live="polite" className="visually-hidden" />

      {/* 1. 196-Country Estate Gatekeeper & Apostille Matrix */}
      <section aria-labelledby={cHeadingId}>
        <div className="max-w-3xl mb-5">
          <h2
            id={cHeadingId}
            className="text-2xl sm:text-3xl font-semibold text-calm-blue-800 mb-2"
            style={headlineStyle}
          >
            196-Country Estate Gatekeeper &amp; Apostille Status
          </h2>
          <p className="text-base text-calm-blue-600 leading-relaxed">
            Look up whether a jurisdiction relies on civil-law notaries,
            common-law probate courts, ex-officio registries, or plural/personal
            status courts, and check 1961 Hague Apostille status.
          </p>
        </div>

        <search
          aria-label="Filter 196-country estate gatekeeper and Apostille desk reference"
          className="mb-4 rounded-xl border border-calm-blue-200 bg-white/80 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
        >
          <div>
            <label
              htmlFor={cQueryId}
              className="block text-xs font-semibold text-calm-blue-700 mb-1"
            >
              Search country or source
            </label>
            <input
              ref={cQueryRef}
              id={cQueryId}
              type="search"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="e.g. Switzerland, probate, UAE..."
              onInput={() => applyCountryFilters(true)}
              className="w-full min-h-11 rounded-lg border border-calm-blue-200 bg-white px-3 py-2 text-sm text-calm-blue-800 focus-visible:outline-2 focus-visible:outline-calm-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor={cRegionId}
              className="block text-xs font-semibold text-calm-blue-700 mb-1"
            >
              Macro-region
            </label>
            <select
              ref={cRegionRef}
              id={cRegionId}
              defaultValue="all"
              onChange={() => applyCountryFilters(true)}
              className="w-full min-h-11 rounded-lg border border-calm-blue-200 bg-white px-3 py-2 text-sm text-calm-blue-800 focus-visible:outline-2 focus-visible:outline-calm-blue-500"
            >
              <option value="all">All {countryRows.length} countries</option>
              {regions.map((region) => (
                <option key={region} value={region}>
                  {region}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor={cGatekeeperId}
              className="block text-xs font-semibold text-calm-blue-700 mb-1"
            >
              Estate gatekeeper
            </label>
            <select
              ref={cGateRef}
              id={cGatekeeperId}
              defaultValue="all"
              onChange={() => applyCountryFilters(true)}
              className="w-full min-h-11 rounded-lg border border-calm-blue-200 bg-white px-3 py-2 text-sm text-calm-blue-800 focus-visible:outline-2 focus-visible:outline-calm-blue-500"
            >
              <option value="all">All estate models</option>
              <option value="civil_law_notary">Civil-law notary</option>
              <option value="common_law_probate_court">
                Common-law probate court
              </option>
              <option value="ex_officio_court_or_notary">
                Ex-officio court or notary
              </option>
              <option value="civil_judicial_or_registry">
                Civil court or registry
              </option>
              <option value="personal_status_or_plural">
                Personal-status or plural courts
              </option>
            </select>
          </div>

          <div>
            <label
              htmlFor={cApostilleId}
              className="block text-xs font-semibold text-calm-blue-700 mb-1"
            >
              Hague Apostille
            </label>
            <select
              ref={cAposRef}
              id={cApostilleId}
              defaultValue="all"
              onChange={() => applyCountryFilters(true)}
              className="w-full min-h-11 rounded-lg border border-calm-blue-200 bg-white px-3 py-2 text-sm text-calm-blue-800 focus-visible:outline-2 focus-visible:outline-calm-blue-500"
            >
              <option value="all">All Apostille states</option>
              <option value="in_force_2026">HCCH #12 in force (2026)</option>
              <option value="entering_force_feb_2027">
                Entering force Feb 2027
              </option>
              <option value="consular_legalization_required">
                Consular legalization required
              </option>
            </select>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span
              ref={cCountRef}
              className="text-xs font-semibold text-calm-blue-600 tabular-nums"
            >
              Showing {countryRows.length} of {countryRows.length} countries
            </span>
            <button
              type="button"
              onClick={() => {
                if (cQueryRef.current) cQueryRef.current.value = "";
                if (cRegionRef.current) cRegionRef.current.value = "all";
                if (cGateRef.current) cGateRef.current.value = "all";
                if (cAposRef.current) cAposRef.current.value = "all";
                applyCountryFilters(true);
                cQueryRef.current?.focus();
              }}
              className="min-h-11 px-3 py-2 rounded-lg border border-calm-blue-200 bg-white hover:bg-calm-blue-50 text-xs font-semibold text-calm-blue-700"
            >
              Reset
            </button>
          </div>
        </search>

        <p
          ref={cEmptyRef}
          hidden
          className="rounded-xl border border-calm-blue-200 bg-white/80 p-6 text-center text-sm text-calm-blue-700"
        >
          No matching countries found. Reset filters to view all 196 jurisdictions.
        </p>

        <div
          ref={cWrapRef}
          tabIndex={0}
          role="region"
          aria-labelledby={cCaptionId}
          className="us-state-table-wrapper rounded-xl border border-calm-blue-200 bg-white shadow-sm"
        >
          <table
            className="us-state-table"
            style={
              {
                "--label-2": '"Estate Gatekeeper"',
                "--label-3": '"Hague Apostille"',
                "--label-4": '"Death Registration"',
                "--label-5": '"Guide & Official Source"',
              } as React.CSSProperties
            }
          >
            <caption id={cCaptionId} className="visually-hidden">
              196-country estate gatekeeper, Hague Apostille, and death
              registration reference
            </caption>
            <thead>
              <tr>
                <th scope="col">Country</th>
                <th scope="col">Estate Gatekeeper</th>
                <th scope="col">Hague Apostille</th>
                <th scope="col">Death Registration</th>
                <th scope="col">Guide &amp; Official Source</th>
              </tr>
            </thead>
            <tbody ref={cTbodyRef}>
              {countryRows.map((row) => (
                <tr
                  key={row.countryCode}
                  data-region={row.macroRegion}
                  data-gatekeeper={row.estateGatekeeper}
                  data-apostille={row.apostilleStatus}
                  data-search={row.searchText}
                >
                  <th scope="row">
                    <div>{row.countryName}</div>
                    <div className="text-[11px] font-normal text-calm-blue-500">
                      {row.countryCode} · {row.macroRegion}
                    </div>
                  </th>
                  <td className="text-calm-blue-800 font-medium">
                    {row.estateGatekeeperLabel}
                  </td>
                  <td>
                    <span
                      className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${APOSTILLE_BADGE_CLASS(row.apostilleStatus)}`}
                    >
                      {row.apostilleStatusLabel}
                    </span>
                  </td>
                  <td className="text-calm-blue-700">
                    {row.registrationWindowLabel}
                  </td>
                  <td>
                    <div className="flex flex-col gap-1">
                      <Link
                        href={row.guideHref}
                        className="text-xs font-semibold text-calm-blue-800 underline hover:text-calm-blue-900"
                      >
                        National guide →
                      </Link>
                      {row.primarySourceUrl ? (
                        <a
                          href={row.primarySourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-calm-blue-600 underline hover:text-calm-blue-800"
                        >
                          {row.primarySourceTitle}
                        </a>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 2. 200-Corridor Bilateral Treaty Lookup */}
      <section aria-labelledby={kHeadingId}>
        <div className="max-w-3xl mb-5">
          <h2
            id={kHeadingId}
            className="text-2xl sm:text-3xl font-semibold text-calm-blue-800 mb-2"
            style={headlineStyle}
          >
            200 Bilateral Corridor Treaty Lookup
          </h2>
          <p className="text-base text-calm-blue-600 leading-relaxed">
            Inspect bilateral document authentication, estate/incapacity
            continuity, and repatriation bridges across Clarvia’s 200 priority
            cross-border corridors.
          </p>
        </div>

        <search
          aria-label="Filter 200 bilateral corridors"
          className="mb-4 rounded-xl border border-calm-blue-200 bg-white/80 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
        >
          <div>
            <label
              htmlFor={kQueryId}
              className="block text-xs font-semibold text-calm-blue-700 mb-1"
            >
              Search corridor or country pair
            </label>
            <input
              ref={kQueryRef}
              id={kQueryId}
              type="search"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="e.g. UK, Spain, US, UAE..."
              onInput={() => applyCorridorFilters(true)}
              className="w-full min-h-11 rounded-lg border border-calm-blue-200 bg-white px-3 py-2 text-sm text-calm-blue-800 focus-visible:outline-2 focus-visible:outline-calm-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor={kDocId}
              className="block text-xs font-semibold text-calm-blue-700 mb-1"
            >
              Public-document bridge
            </label>
            <select
              ref={kDocRef}
              id={kDocId}
              defaultValue="all"
              onChange={() => applyCorridorFilters(true)}
              className="w-full min-h-11 rounded-lg border border-calm-blue-200 bg-white px-3 py-2 text-sm text-calm-blue-800 focus-visible:outline-2 focus-visible:outline-calm-blue-500"
            >
              <option value="all">All document bridges</option>
              <option value="eu_2016_1191_exempt">
                EU Reg 2016/1191 exempt
              </option>
              <option value="ciec_or_bilateral_exempt">
                CIEC Form C / bilateral exempt
              </option>
              <option value="hague_apostille">1961 Hague Apostille</option>
              <option value="consular_legalization">
                Consular legalization required
              </option>
            </select>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span
              ref={kCountRef}
              className="text-xs font-semibold text-calm-blue-600 tabular-nums"
            >
              Showing {corridorRows.length} of {corridorRows.length} corridors
            </span>
            <button
              type="button"
              onClick={() => {
                if (kQueryRef.current) kQueryRef.current.value = "";
                if (kDocRef.current) kDocRef.current.value = "all";
                applyCorridorFilters(true);
                kQueryRef.current?.focus();
              }}
              className="min-h-11 px-3 py-2 rounded-lg border border-calm-blue-200 bg-white hover:bg-calm-blue-50 text-xs font-semibold text-calm-blue-700"
            >
              Reset
            </button>
          </div>
        </search>

        <p
          ref={kEmptyRef}
          hidden
          className="rounded-xl border border-calm-blue-200 bg-white/80 p-6 text-center text-sm text-calm-blue-700"
        >
          No matching corridors found. Reset filters to view all 200 corridors.
        </p>

        <div
          ref={kWrapRef}
          tabIndex={0}
          role="region"
          aria-labelledby={kCaptionId}
          className="us-state-table-wrapper rounded-xl border border-calm-blue-200 bg-white shadow-sm"
        >
          <table
            className="us-state-table"
            style={
              {
                "--label-2": '"Document Bridge"',
                "--label-3": '"Succession / Continuity"',
                "--label-4": '"Repatriation & Score"',
                "--label-5": '"Corridor Guide"',
              } as React.CSSProperties
            }
          >
            <caption id={kCaptionId} className="visually-hidden">
              200 bilateral corridor treaty integration desk reference
            </caption>
            <thead>
              <tr>
                <th scope="col">Corridor</th>
                <th scope="col">Document Bridge</th>
                <th scope="col">Succession / Continuity</th>
                <th scope="col">Repatriation &amp; Score</th>
                <th scope="col">Corridor Guide</th>
              </tr>
            </thead>
            <tbody ref={kTbodyRef}>
              {corridorRows.map((row) => (
                <tr
                  key={row.id}
                  data-doc={row.docBridgeCode}
                  data-search={row.searchText}
                >
                  <th scope="row">
                    <div>{row.corridorLabel}</div>
                    <div className="text-[11px] font-normal text-calm-blue-500">
                      {row.countryOfDeathCode} ↔ {row.citizenshipCountryCode} ·{" "}
                      {row.trackLabel}
                    </div>
                  </th>
                  <td className="text-calm-blue-800">{row.docBridgeLabel}</td>
                  <td className="text-calm-blue-700">
                    {row.continuityBridgeLabel}
                  </td>
                  <td>
                    <span
                      className={`inline-block rounded-full border px-2 py-0.5 text-xs font-semibold tabular-nums mr-1.5 ${SCORE_PILL_CLASS(row.compositeScore)}`}
                    >
                      {row.compositeScore.toFixed(1)} / 4.0
                    </span>
                    <span className="text-xs text-calm-blue-600">
                      {row.repatriationBridgeLabel}
                    </span>
                  </td>
                  <td>
                    <Link
                      href={row.guideHref}
                      className="text-xs font-semibold text-calm-blue-800 underline hover:text-calm-blue-900"
                    >
                      Open checklist →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
