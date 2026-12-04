"use client";

import { useEffect } from "react";
import { signOutCurrentOrigin } from "@/lib/client-auth";
import ShimLoader from "@/components/ShimLoader";

export default function LogoutPage() {
  useEffect(() => {
    let active = true;

    async function performSignOut() {
      try {
        await signOutCurrentOrigin();
      } finally {
        if (active) {
          const errorCode = new URLSearchParams(window.location.search).get("error");
          window.location.replace(
            errorCode ? `/login?error=${encodeURIComponent(errorCode)}` : "/login"
          );
        }
      }
    }

    performSignOut();

    return () => {
      active = false;
    };
  }, []);

  return <ShimLoader theme="light" label="Signing out securely" />;
}
