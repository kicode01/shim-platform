import type { Metadata } from "next";
import { Suspense } from "react";
import ValidateSearchClient from "./ValidateSearchClient";
import ShimLoader from "@/components/ShimLoader";

export const metadata: Metadata = {
  title: "Verify",
  description: "Verify credentials.",
};

export default function ValidatePage() {
  return (
    <Suspense fallback={<ShimLoader theme="dark" label="Loading verifier" />}>
      <ValidateSearchClient />
    </Suspense>
  );
}
