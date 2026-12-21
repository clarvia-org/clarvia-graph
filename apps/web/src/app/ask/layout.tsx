import type { Metadata } from "next";
import AnalyticsRouteTracker from "@/components/AnalyticsRouteTracker";
import DocumentShell, { ROOT_BASE_METADATA } from "@/components/DocumentShell";

export const metadata: Metadata = ROOT_BASE_METADATA;

export default function AskLayout({ children }: { children: React.ReactNode }) {
  return (
    <DocumentShell lang="en">
      {children}
      <AnalyticsRouteTracker />
    </DocumentShell>
  );
}
