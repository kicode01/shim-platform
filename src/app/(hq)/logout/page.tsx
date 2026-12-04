"use client";

import { useEffect } from "react";
import { Loader2 } from "lucide-react";
import { signOutCurrentOrigin } from "@/lib/client-auth";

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

  return (
    <div className="flex-1 flex flex-col items-center justify-center bg-white min-h-screen text-zinc-600">
      <div className="flex items-center gap-3">
        <Loader2 className="w-5 h-5 animate-spin text-zinc-900" />
        <span className="text-sm font-medium">Signing you out securely across all domains...</span>
      </div>
    </div>
  );
}
