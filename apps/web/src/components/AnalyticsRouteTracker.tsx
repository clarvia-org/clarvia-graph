"use client";

import { Suspense, useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  buildSanitizedPageLocation,
  sanitizeAnalyticsPath,
  trackPageView,
} from "@/lib/analytics";
import { captureAskSource } from "@/lib/ask-source";

function RouteTrackerInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    const search = searchParams.toString();
    captureAskSource(search);
    const path = search ? `${pathname}?${search}` : pathname;
    if (lastPath.current === path) return;
    lastPath.current = path;
    const cleanPath = sanitizeAnalyticsPath(path);
    let previousLocation: string | undefined;
    if (typeof window !== "undefined") {
      const initialPath = window.__clarviaInitialPvPath;
      window.__clarviaInitialPvPath = undefined;
      window.__clarviaInitialPvDone = true;
      if (initialPath === cleanPath) {
        if (!window.__clarviaLastPvLocation) {
          window.__clarviaLastPvLocation = buildSanitizedPageLocation(
            path,
            window.location.href,
          );
        }
        return;
      }
      previousLocation = window.__clarviaLastPvLocation;
    }
    const nextLocation = trackPageView(path, previousLocation);
    if (typeof window !== "undefined" && nextLocation) {
      window.__clarviaLastPvLocation = nextLocation;
    }
  }, [pathname, searchParams]);

  return null;
}

export default function AnalyticsRouteTracker() {
  return (
    <Suspense fallback={null}>
      <RouteTrackerInner />
    </Suspense>
  );
}
