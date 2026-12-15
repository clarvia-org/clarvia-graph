"use client";

import Link from "next/link";
import { type ReactNode } from "react";
import { trackMembershipCtaClick } from "@/lib/analytics";

export interface PatronCtaLinkProps {
  href: string;
  sourceSurface: string;
  targetType?: "individual" | "organization";
  guideSlug?: string;
  language?: string;
  className?: string;
  children: ReactNode;
}

export default function PatronCtaLink({
  href,
  sourceSurface,
  targetType,
  guideSlug,
  language,
  className,
  children,
}: PatronCtaLinkProps) {
  return (
    <Link
      href={href}
      className={className}
      onClick={() =>
        trackMembershipCtaClick({
          source_surface: sourceSurface,
          target_type: targetType,
          guide_slug: guideSlug,
          language,
        })
      }
    >
      {children}
    </Link>
  );
}
