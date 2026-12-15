"use client";

import { useState } from "react";

export default function WorkplaceKitCopyCard({
  title,
  description,
  snippet,
}: {
  title: string;
  description: string;
  snippet: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Ignore clipboard restrictions
    }
  }

  return (
    <div className="glass-panel p-5 border border-calm-blue-200 bg-white/85 flex flex-col justify-between gap-4">
      <div className="space-y-2">
        <h3 className="text-base font-semibold text-calm-blue-800">{title}</h3>
        <p className="text-xs text-calm-blue-600 leading-relaxed">
          {description}
        </p>
        <pre className="rounded-lg border border-calm-blue-200 bg-white p-3 text-xs text-calm-blue-800 whitespace-pre-wrap break-words leading-relaxed font-sans">
          {snippet}
        </pre>
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleCopy}
          className="btn-secondary px-4 py-2 text-xs min-h-11 inline-flex items-center"
        >
          {copied ? "Copied to clipboard" : "Copy text snippet"}
        </button>
        <span role="status" className="text-xs font-medium text-calm-blue-700">
          {copied ? "Ready to paste" : ""}
        </span>
      </div>
    </div>
  );
}
