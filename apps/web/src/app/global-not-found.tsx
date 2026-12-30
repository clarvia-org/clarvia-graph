import type { Metadata } from "next";
import DocumentShell from "@/components/DocumentShell";
import NotFoundContent from "@/components/NotFoundContent";

export const metadata: Metadata = {
  title: "Page not found | Clarvia",
};

export default function GlobalNotFound() {
  return (
    <DocumentShell lang="en">
      <NotFoundContent />
    </DocumentShell>
  );
}
