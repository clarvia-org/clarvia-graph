"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef } from "react";
import OfficialSourceLink from "@/components/OfficialSourceLink";
import { headlineStyle } from "../../data";
import type {
  CaregiverProtectionRegime,
  MacroRegion,
} from "@/content/research/advance-directives-incapacity-study";

export type EmployerLeaveRow = {
  countryCode: string;
  countryName: string;
  macroRegion: MacroRegion;
  guideHref: string;
  caregiverProtectionRegime: CaregiverProtectionRegime;
  caregiverProtectionLabel: string;
  advanceDirectiveLabel: string;
  registrationWindowLabel: string;
  apostilleStatusLabel: string;
  primarySourceTitle: string;
  primarySourceUrl: string;
  searchText: string;
};

const CAREGIVER_BADGE_CLASS = (regime: CaregiverProtectionRegime): string => {
  switch (regime) {
    case "paid_caregiver_or_palliative_leave":
      return "bg-emerald-50 text-emerald-800 border-emerald-200";
    case "carer_allowance_or_job_protected_leave":
      return "bg-calm-blue-50 text-calm-blue-800 border-calm-blue-200";
    default:
      return "bg-slate-100 text-slate-800 border-slate-300";
  }
};

export default function EmployerCaregiverLeaveTable({
  rows,
  regions,
}: {
  rows: readonly EmployerLeaveRow[];
  regions: readonly MacroRegion[];
}) {
  const baseId = useId();
  const headingId = `${baseId}-heading`;
  const captionId = `${baseId}-caption`;
  const queryId = `${baseId}-query`;
  const regionFilterId = `${baseId}-region`;
  const regimeFilterId = `${baseId}-regime`;

  const tbodyRef = useRef<HTMLTableSectionElement | null>(null);
  const queryRef = useRef<HTMLInputElement | null>(null);
  const regionSelectRef = useRef<HTMLSelectElement | null>(null);
  const regimeSelectRef = useRef<HTMLSelectElement | null>(null);
  const countRef = useRef<HTMLSpanElement | null>(null);
  const emptyRef = useRef<HTMLParagraphElement | null>(null);
  const tableRegionRef = useRef<HTMLDivElement | null>(null);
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

  const applyFilters = useCallback(
    (shouldAnnounce = true) => {
      const tbody = tbodyRef.current;
      if (!tbody) return;

      const query = (queryRef.current?.value ?? "").trim().toLowerCase();
      const regionVal = regionSelectRef.current?.value ?? "all";
      const regimeVal = regimeSelectRef.current?.value ?? "all";

      const trs = Array.from(tbody.querySelectorAll("tr"));
      let visible = 0;

      for (const tr of trs) {
        const matchesQuery =
          !query || (tr.dataset.search ?? "").includes(query);
        const matchesRegion =
          regionVal === "all" || tr.dataset.region === regionVal;
        const matchesRegime =
          regimeVal === "all" || tr.dataset.regime === regimeVal;

        const show = matchesQuery && matchesRegion && matchesRegime;
        tr.hidden = !show;
        if (show) visible += 1;
      }

      if (countRef.current) {
        countRef.current.textContent = `Showing ${visible} of ${rows.length} countries`;
      }
      if (emptyRef.current) {
        emptyRef.current.hidden = visible > 0;
      }
      if (tableRegionRef.current) {
        tableRegionRef.current.hidden = visible === 0;
      }
      if (shouldAnnounce) {
        announce(`Showing ${visible} of ${rows.length} countries`);
      }
    },
    [announce, rows.length],
  );

  const handleReset = useCallback(() => {
    if (queryRef.current) queryRef.current.value = "";
    if (regionSelectRef.current) regionSelectRef.current.value = "all";
    if (regimeSelectRef.current) regimeSelectRef.current.value = "all";
    applyFilters(true);
    queryRef.current?.focus();
  }, [applyFilters]);

  useEffect(() => {
    applyFilters(false);
  }, [applyFilters]);

  return (
    <section aria-labelledby={headingId} className="mb-12">
      <div className="max-w-3xl mb-5">
        <h2
          id={headingId}
          className="text-2xl sm:text-3xl font-semibold text-calm-blue-800 mb-2"
          style={headlineStyle}
        >
          196-Country Employer Caregiver Leave &amp; Civil Timing Reference
        </h2>
        <p className="text-base text-calm-blue-600 leading-relaxed">
          Filter by country, region, or statutory family caregiver protection
          tier. Each row links to Clarvia’s source-verified serious-illness guide
          and primary official statute or portal.
        </p>
      </div>

      <search
        aria-label="Filter 196-country employer caregiver leave reference"
        className="mb-4 rounded-xl border border-calm-blue-200 bg-white/80 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end"
      >
        <div>
          <label
            htmlFor={queryId}
            className="block text-xs font-semibold text-calm-blue-700 mb-1"
          >
            Search country or authority
          </label>
          <input
            ref={queryRef}
            id={queryId}
            type="search"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="e.g. Germany, Canada, Singapore..."
            onInput={() => applyFilters(true)}
            className="w-full min-h-11 rounded-lg border border-calm-blue-200 bg-white px-3 py-2 text-sm text-calm-blue-800 focus-visible:outline-2 focus-visible:outline-calm-blue-500"
          />
        </div>

        <div>
          <label
            htmlFor={regionFilterId}
            className="block text-xs font-semibold text-calm-blue-700 mb-1"
          >
            Macro-region
          </label>
          <select
            ref={regionSelectRef}
            id={regionFilterId}
            defaultValue="all"
            onChange={() => applyFilters(true)}
            className="w-full min-h-11 rounded-lg border border-calm-blue-200 bg-white px-3 py-2 text-sm text-calm-blue-800 focus-visible:outline-2 focus-visible:outline-calm-blue-500"
          >
            <option value="all">All {rows.length} countries</option>
            {regions.map((region) => (
              <option key={region} value={region}>
                {region}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={regimeFilterId}
            className="block text-xs font-semibold text-calm-blue-700 mb-1"
          >
            Caregiver leave protection
          </label>
          <select
            ref={regimeSelectRef}
            id={regimeFilterId}
            defaultValue="all"
            onChange={() => applyFilters(true)}
            className="w-full min-h-11 rounded-lg border border-calm-blue-200 bg-white px-3 py-2 text-sm text-calm-blue-800 focus-visible:outline-2 focus-visible:outline-calm-blue-500"
          >
            <option value="all">All protection tiers</option>
            <option value="paid_caregiver_or_palliative_leave">
              Paid caregiver or palliative leave
            </option>
            <option value="carer_allowance_or_job_protected_leave">
              Carer allowance or job-protected leave
            </option>
            <option value="patient_sick_or_invalidity_only">
              Patient sick or invalidity benefits only
            </option>
          </select>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span
            ref={countRef}
            className="text-xs font-semibold text-calm-blue-600 tabular-nums"
          >
            Showing {rows.length} of {rows.length} countries
          </span>
          <button
            type="button"
            onClick={handleReset}
            className="min-h-11 px-3.5 py-2 rounded-lg border border-calm-blue-200 bg-white hover:bg-calm-blue-50 text-xs font-semibold text-calm-blue-700"
          >
            Reset
          </button>
        </div>
      </search>

      <p ref={statusRef} aria-live="polite" className="visually-hidden" />

      <p
        ref={emptyRef}
        hidden
        className="rounded-xl border border-calm-blue-200 bg-white/80 p-6 text-center text-sm text-calm-blue-700"
      >
        No matching countries found. Adjust your search or reset filters.
      </p>

      <div
        ref={tableRegionRef}
        tabIndex={0}
        role="region"
        aria-labelledby={captionId}
        className="us-state-table-wrapper rounded-xl border border-calm-blue-200 bg-white shadow-sm"
      >
        <table
          className="us-state-table"
          style={
            {
              "--label-2": '"Caregiver Protection"',
              "--label-3": '"Death Registration Window"',
              "--label-4": '"Advance Directives"',
              "--label-5": '"Guide & Official Source"',
            } as React.CSSProperties
          }
        >
          <caption id={captionId} className="visually-hidden">
            196-country employer caregiver protection, civil registration window,
            and advance directive reference table
          </caption>
          <thead>
            <tr>
              <th scope="col">Country</th>
              <th scope="col">Caregiver Protection</th>
              <th scope="col">Death Registration Window</th>
              <th scope="col">Advance Directives</th>
              <th scope="col">Guide &amp; Official Source</th>
            </tr>
          </thead>
          <tbody ref={tbodyRef}>
            {rows.map((row) => (
              <tr
                key={row.countryCode}
                data-region={row.macroRegion}
                data-regime={row.caregiverProtectionRegime}
                data-search={row.searchText}
              >
                <th scope="row">
                  <div>{row.countryName}</div>
                  <div className="text-[11px] font-normal text-calm-blue-600">
                    {row.countryCode} · {row.macroRegion}
                  </div>
                </th>
                <td>
                  <span
                    className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${CAREGIVER_BADGE_CLASS(row.caregiverProtectionRegime)}`}
                  >
                    {row.caregiverProtectionLabel}
                  </span>
                </td>
                <td className="text-calm-blue-700">
                  {row.registrationWindowLabel}
                </td>
                <td className="text-calm-blue-700">
                  {row.advanceDirectiveLabel}
                </td>
                <td>
                  <div className="flex flex-col gap-1">
                    <Link
                      href={row.guideHref}
                      className="text-xs font-semibold text-calm-blue-800 underline hover:text-calm-blue-900"
                    >
                      Serious-illness guide →
                    </Link>
                    <OfficialSourceLink
                      href={row.primarySourceUrl}
                      slug="global-employer-bereavement-caregiver-leave"
                      language="en"
                      linkKind="authority"
                      className="text-[11px] text-calm-blue-600 underline hover:text-calm-blue-800"
                    >
                      {row.primarySourceTitle}
                    </OfficialSourceLink>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
