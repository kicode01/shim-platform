import type { Metadata } from "next";
import GenerateClient from "./GenerateClient";
import { Suspense } from "react";
import { requireDashboardPageAccess } from "@/lib/auth-guard";
import { IssuePageSkeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = {
  title: "Issue",
  description: "Issue event certificates.",
};

export default async function GenerateCertificatesPage() {
  await requireDashboardPageAccess("issue");

  return (
    <Suspense fallback={<IssuePageSkeleton />}>
      <GenerateClient />
    </Suspense>
  );
}
