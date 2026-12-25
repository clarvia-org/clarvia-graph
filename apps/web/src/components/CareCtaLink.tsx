"use client";

import Link from "next/link";
import { type ReactNode } from "react";
import { trackCareCardClick } from "@/lib/analytics";

export interface CareCtaLinkProps {
  href: string;
  sourceSurface: "guide_top_pointer" | "guide_post_checklist" | "footer";
  guideSlug?: string;
  currency?: string;
  className?: string;
  children: ReactNode;
}

export default function CareCtaLink({
  href,
  sourceSurface,
  guideSlug,
  currency,
  className,
  children,
}: CareCtaLinkProps) {
  return (
    <Link
      href={href}
      className={className}
      onClick={() =>
        trackCareCardClick({
          source_surface: sourceSurface,
          guide_slug: guideSlug,
          currency,
        })
      }
    >
      {children}
    </Link>
  );
}
