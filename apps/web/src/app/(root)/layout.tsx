import type { Metadata } from "next";
import DocumentShell, { ROOT_BASE_METADATA } from "@/components/DocumentShell";

export const metadata: Metadata = ROOT_BASE_METADATA;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <DocumentShell lang="en">{children}</DocumentShell>;
}
