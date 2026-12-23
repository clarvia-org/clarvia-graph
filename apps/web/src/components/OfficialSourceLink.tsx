"use client";

import { type MouseEvent, type ReactNode } from "react";
import { trackOfficialSourceClick } from "@/lib/analytics";

export function isExternalOfficialUrl(
  href: string | null | undefined,
  currentHostname?: string,
): boolean {
  const trimmed = href?.trim() ?? "";
  if (!/^https?:\/\//i.test(trimmed)) return false;
  try {
    const host = new URL(trimmed).hostname.toLowerCase();
    if (!host) return false;
    if (host === "clarvia.org" || host === "www.clarvia.org") return false;
    if (currentHostname && host === currentHostname.toLowerCase()) return false;
    return true;
  } catch {
    return false;
  }
}

export interface OfficialSourceLinkProps {
  href: string | null | undefined;
  slug: string;
  language?: string;
  linkKind: "authority" | "source";
  className?: string;
  children?: ReactNode;
}

export default function OfficialSourceLink({
  href,
  slug,
  language,
  linkKind,
  className,
  children,
}: OfficialSourceLinkProps) {
  const trimmed = href?.trim() ?? "";
  if (!/^https?:\/\//i.test(trimmed)) return null;

  function handleTrack(event: MouseEvent<HTMLAnchorElement>) {
    if (event.type === "auxclick" && event.button !== 1) return;
    const currentHost =
      typeof window !== "undefined" ? window.location.hostname : undefined;
    if (!isExternalOfficialUrl(trimmed, currentHost)) return;
    trackOfficialSourceClick({
      slug,
      language,
      destination: trimmed,
      link_kind: linkKind,
    });
  }

  return (
    <a
      href={trimmed}
      target="_blank"
      rel="noopener noreferrer"
      onClick={handleTrack}
      onAuxClick={handleTrack}
      className={className}
    >
      {children}
    </a>
  );
}
