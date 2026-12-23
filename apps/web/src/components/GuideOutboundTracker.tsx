"use client";

import { useEffect } from "react";
import { isExternalOfficialUrl, trackOfficialSourceClick } from "@/lib/analytics";

export function classifyGuideOutboundAnchor(
  anchor: {
    getAttribute(name: string): string | null;
    closest(selector: string): unknown;
  },
  currentHostname?: string,
): {
  destination: string;
  link_kind: "authority" | "source";
} | null {
  if (anchor.getAttribute("data-official-source-tracked") === "true") return null;
  const href = anchor.getAttribute("href")?.trim() ?? "";
  if (!isExternalOfficialUrl(href, currentHostname)) return null;

  const inContacts = Boolean(anchor.closest('[aria-labelledby="official-contacts-heading"]'));
  const inSources = Boolean(anchor.closest('[aria-labelledby="official-sources-heading"]'));
  const inStateLookup = Boolean(anchor.closest('[aria-labelledby="us-state-lookup-heading"]'));
  const inSteps = Boolean(anchor.closest('[aria-labelledby="five-step-heading"]'));
  const inIntro = Boolean(anchor.closest('[data-guide-intro="true"]'));
  if (!inContacts && !inSources && !inStateLookup && !inSteps && !inIntro) return null;

  return {
    destination: href,
    link_kind: inContacts || inStateLookup ? "authority" : "source",
  };
}

export default function GuideOutboundTracker({
  slug,
  lang,
}: {
  slug: string;
  lang: string;
}) {
  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (event.type === "auxclick" && event.button !== 1) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;

      const match = classifyGuideOutboundAnchor(anchor, window.location.hostname);
      if (!match) return;

      trackOfficialSourceClick({
        slug,
        language: lang === "lu" ? "lb" : lang,
        destination: match.destination,
        link_kind: match.link_kind,
      });
    }

    document.addEventListener("click", handleClick, { capture: true });
    document.addEventListener("auxclick", handleClick, { capture: true });
    return () => {
      document.removeEventListener("click", handleClick, { capture: true });
      document.removeEventListener("auxclick", handleClick, { capture: true });
    };
  }, [slug, lang]);

  return null;
}
