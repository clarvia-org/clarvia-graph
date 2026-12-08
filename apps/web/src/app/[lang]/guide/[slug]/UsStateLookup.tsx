"use client";

import { useId, useMemo, useState, type CSSProperties } from "react";
import Link from "next/link";
import { headlineStyle } from "@/app/[lang]/data";
import type { UsStateReference } from "@/content/us-states-reference";

function stateGuideHref(slug: string): string {
  return `/en/guide/${slug}`;
}

export type UsStateSpokeCard = {
  slug: string;
  subdivisionName: string;
  subdivisionCode: string;
  title: string;
  cardSummary: string;
};

export function buildStateAskPrefill(
  state: UsStateReference,
  mode: "bereavement" | "terminal",
): string {
  if (mode === "terminal") {
    return `We are preparing for a serious or terminal illness in ${state.name}, United States. We need local guidance on ${state.advanceDirectiveName}, ${state.medicalOrderName}, caregiver leave, and care coordination in ${state.name}.`;
  }
  return `A family member has died in ${state.name}, United States. We need county-level guidance on vital records registration, ${state.probateCourtName} filings, and survivor benefits in ${state.name}.`;
}

export default function UsStateLookup({
  mode,
  states,
  stateGuides,
}: {
  mode: "bereavement" | "terminal";
  states: UsStateReference[];
  stateGuides: UsStateSpokeCard[];
}) {
  const baseId = useId();
  const selectId = `${baseId}-state-select`;
  const hintId = `${baseId}-state-hint`;
  const tableCaptionId = `${baseId}-state-table-caption`;

  const [selectedCode, setSelectedCode] = useState<string>(
    states.find((s) => s.code === "CA")?.code ?? states[0]?.code ?? "CA",
  );

  const selected = useMemo(
    () => states.find((s) => s.code === selectedCode) ?? states[0],
    [states, selectedCode],
  );

  const tableStyle = useMemo(
    () =>
      (mode === "bereavement"
        ? {
            "--label-2": '"Vital Records"',
            "--label-3": '"Probate Court"',
            "--label-4": '"Small Estate Limit"',
            "--label-5": '"State Death Tax"',
          }
        : {
            "--label-2": '"Advance Directive"',
            "--label-3": '"Medical Order"',
            "--label-4": '"Paid Family Leave"',
            "--label-5": '"State Health & Vital Records"',
          }) as CSSProperties,
    [mode],
  );

  function handleAskForState() {
    if (!selected || typeof window === "undefined") return;
    const question = buildStateAskPrefill(selected, mode);
    window.dispatchEvent(
      new CustomEvent("clarvia:prefill-ask", { detail: { question } }),
    );
  }

  return (
    <section
      id="us-state-lookup"
      aria-labelledby="us-state-lookup-heading"
      className="mb-10 rounded-2xl border border-calm-blue-200 bg-white/85 p-5 sm:p-6 shadow-sm space-y-6"
    >
      <div>
        <h2
          id="us-state-lookup-heading"
          className="text-xl sm:text-2xl font-semibold text-calm-blue-800 mb-2"
          style={headlineStyle}
        >
          U.S. State-by-State Rules &amp; Official Registries (50 States + DC)
        </h2>
        <p className="text-sm text-calm-blue-700 leading-relaxed">
          {mode === "bereavement"
            ? "While Social Security, VA, Medicare, IRS Form 1040/1041, and the FTC Funeral Rule apply nationwide, death registration, cremation waiting periods, probate courts, small-estate thresholds, and state death taxes are set by each state. Choose a state below or read one of our dedicated state checklists."
            : "While Medicare Hospice, HIPAA, Social Security Compassionate Allowances, and federal FMLA apply nationwide, advance directive forms, POLST/MOLST orders, and paid family leave programs are governed by state law. Choose a state below to see its rules."}
        </p>
      </div>

      {mode === "bereavement" && stateGuides.length > 0 ? (
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-calm-blue-600 mb-3">
            Dedicated State Bereavement Checklists
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {stateGuides.map((spoke) => (
              <Link
                key={spoke.slug}
                href={stateGuideHref(spoke.slug)}
                className="rounded-xl border border-calm-blue-200 bg-calm-blue-50/70 hover:bg-calm-blue-100/70 p-4 transition-colors block focus-visible:outline-2 focus-visible:outline-calm-blue-700 focus-visible:outline-offset-2"
              >
                <span className="text-xs font-semibold text-calm-blue-600 block mb-0.5">
                  {spoke.subdivisionName} ({spoke.subdivisionCode})
                </span>
                <span className="text-sm font-semibold text-calm-blue-800 leading-snug block">
                  {spoke.subdivisionName} 5-Step Bereavement Checklist
                </span>
              </Link>
            ))}
          </div>
        </div>
      ) : null}

      <div className="rounded-xl border border-calm-blue-200 bg-calm-blue-50/50 p-4 sm:p-5 space-y-4">
        <div>
          <label
            htmlFor={selectId}
            className="block text-sm font-semibold text-calm-blue-800 mb-1"
          >
            Select a U.S. state or the District of Columbia
          </label>
          <p id={hintId} className="text-xs text-calm-blue-600 mb-2">
            View official vital records portals, probate court names, small-estate thresholds, and state tax or care rules.
          </p>
          <select
            id={selectId}
            aria-describedby={hintId}
            value={selected?.code ?? "CA"}
            onChange={(e) => setSelectedCode(e.target.value)}
            className="w-full sm:max-w-md min-h-11 px-3.5 py-2.5 rounded-xl border border-calm-blue-300 bg-white text-sm font-medium text-calm-blue-900 focus-visible:outline-2 focus-visible:outline-calm-blue-700 focus-visible:outline-offset-2"
          >
            {states.map((st) => (
              <option key={st.code} value={st.code}>
                {st.name} ({st.code})
              </option>
            ))}
          </select>
        </div>

        {selected ? (
          <div
            aria-live="polite"
            className="rounded-xl border border-calm-blue-200 bg-white p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-calm-blue-100 pb-2.5">
              <h3 className="text-base font-semibold text-calm-blue-900">
                {selected.name} ({selected.subdivisionCode})
              </h3>
              {mode === "bereavement" && selected.guideSlug ? (
                <Link
                  href={stateGuideHref(selected.guideSlug)}
                  className="text-xs font-semibold text-calm-blue-800 underline hover:text-calm-blue-900 focus-visible:outline-2 focus-visible:outline-calm-blue-700 focus-visible:outline-offset-2"
                >
                  Open full {selected.name} 5-step checklist
                </Link>
              ) : null}
            </div>

            {mode === "bereavement" ? (
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-calm-blue-500">
                    Official Vital Records Office
                  </dt>
                  <dd className="mt-0.5 text-calm-blue-800">
                    <a
                      href={selected.vitalRecordsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium underline text-calm-blue-800 hover:text-calm-blue-900"
                    >
                      {selected.vitalRecordsAgency}
                    </a>
                    {selected.vitalRecordsNote ? (
                      <span className="block text-xs text-calm-blue-600 mt-0.5">
                        {selected.vitalRecordsNote}
                      </span>
                    ) : null}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-calm-blue-500">
                    Probate Court
                  </dt>
                  <dd className="mt-0.5 text-calm-blue-800">
                    {selected.probateCourtName}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-calm-blue-500">
                    Small Estate Threshold
                  </dt>
                  <dd className="mt-0.5 text-calm-blue-800">
                    {selected.smallEstateSummary}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-calm-blue-500">
                    State Death Tax &amp; Marital Property
                  </dt>
                  <dd className="mt-0.5 text-calm-blue-800">
                    <span className="block">{selected.stateDeathTax}</span>
                    <span className="block text-xs text-calm-blue-600 mt-0.5">
                      {selected.propertyRegime}
                    </span>
                  </dd>
                </div>
              </dl>
            ) : (
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-calm-blue-500">
                    Statutory Advance Directive
                  </dt>
                  <dd className="mt-0.5 text-calm-blue-800">
                    {selected.advanceDirectiveName}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-calm-blue-500">
                    Emergency Medical Order
                  </dt>
                  <dd className="mt-0.5 text-calm-blue-800">
                    {selected.medicalOrderName}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-calm-blue-500">
                    State Paid Family Leave
                  </dt>
                  <dd className="mt-0.5 text-calm-blue-800">
                    {selected.paidFamilyLeave}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-calm-blue-500">
                    State Health &amp; Vital Records
                  </dt>
                  <dd className="mt-0.5 text-calm-blue-800">
                    <a
                      href={selected.vitalRecordsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium underline text-calm-blue-800 hover:text-calm-blue-900"
                    >
                      {selected.vitalRecordsAgency}
                    </a>
                  </dd>
                </div>
              </dl>
            )}

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleAskForState}
                className="min-h-11 px-4 py-2 rounded-xl bg-calm-blue-800 hover:bg-calm-blue-900 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-calm-blue-700 focus-visible:outline-offset-2"
              >
                Ask Clarvia for {selected.name} Local Rules
              </button>
              {mode === "bereavement" && selected.guideSlug ? (
                <Link
                  href={stateGuideHref(selected.guideSlug)}
                  className="min-h-11 inline-flex items-center px-3.5 py-2 rounded-xl border border-calm-blue-300 bg-white hover:bg-calm-blue-50 text-xs sm:text-sm font-semibold text-calm-blue-800 transition-colors focus-visible:outline-2 focus-visible:outline-calm-blue-700 focus-visible:outline-offset-2"
                >
                  Read {selected.name} Guide
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      <details className="rounded-xl border border-calm-blue-200 bg-white p-4">
        <summary className="disclosure-summary text-sm font-semibold text-calm-blue-800 focus-visible:outline-2 focus-visible:outline-calm-blue-700 focus-visible:outline-offset-2">
          <span aria-hidden="true" className="disclosure-chevron text-xs">
            ▼
          </span>
          <span>
            Compare all 50 states &amp; District of Columbia ({states.length} jurisdictions)
          </span>
        </summary>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby={tableCaptionId}
          className="us-state-table-wrapper mt-4 rounded-xl border border-calm-blue-100"
        >
          <table className="us-state-table" style={tableStyle}>
            <caption
              id={tableCaptionId}
              className="text-left text-xs font-medium text-calm-blue-600 px-3 py-2 bg-calm-blue-50/70 border-b border-calm-blue-100"
            >
              {mode === "bereavement"
                ? "U.S. state vital records portals, probate courts, small-estate thresholds, and state death taxes across all 50 states and DC"
                : "U.S. state advance directives, medical orders, paid family leave, and health portals across all 50 states and DC"}
            </caption>
            <thead>
              {mode === "bereavement" ? (
                <tr>
                  <th scope="col">State</th>
                  <th scope="col">Vital Records Office</th>
                  <th scope="col">Probate Court</th>
                  <th scope="col">Small Estate Limit</th>
                  <th scope="col">State Death Tax</th>
                </tr>
              ) : (
                <tr>
                  <th scope="col">State</th>
                  <th scope="col">Advance Directive</th>
                  <th scope="col">Medical Order</th>
                  <th scope="col">Paid Family Leave</th>
                  <th scope="col">State Health &amp; Vital Records</th>
                </tr>
              )}
            </thead>
            <tbody>
              {states.map((st) => (
                <tr key={st.code}>
                  <th scope="row">
                    {mode === "bereavement" && st.guideSlug ? (
                      <Link
                        href={stateGuideHref(st.guideSlug)}
                        className="underline font-semibold text-calm-blue-800 hover:text-calm-blue-900"
                      >
                        {st.name} ({st.code})
                      </Link>
                    ) : (
                      <span>
                        {st.name} ({st.code})
                      </span>
                    )}
                  </th>
                  {mode === "bereavement" ? (
                    <>
                      <td>
                        <a
                          href={st.vitalRecordsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline text-calm-blue-800 hover:text-calm-blue-900"
                        >
                          {st.vitalRecordsAgency}
                        </a>
                      </td>
                      <td>{st.probateCourtName}</td>
                      <td>{st.smallEstateSummary}</td>
                      <td>{st.stateDeathTax}</td>
                    </>
                  ) : (
                    <>
                      <td>{st.advanceDirectiveName}</td>
                      <td>{st.medicalOrderName}</td>
                      <td>{st.paidFamilyLeave}</td>
                      <td>
                        <a
                          href={st.vitalRecordsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline text-calm-blue-800 hover:text-calm-blue-900"
                        >
                          {st.vitalRecordsAgency}
                        </a>
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      <p className="text-xs text-calm-blue-600 leading-relaxed">
        Federal directory:{" "}
        <a
          href="https://www.cdc.gov/nchs/w2w/index.htm"
          target="_blank"
          rel="noopener noreferrer"
          className="underline font-medium text-calm-blue-800 hover:text-calm-blue-900"
        >
          CDC National Center for Health Statistics (Where to Write for Vital Records)
        </a>
        .
      </p>
    </section>
  );
}
