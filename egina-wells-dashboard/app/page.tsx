"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { trackEvent } from "@/lib/telemetry";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    router.prefetch("/production-kpi");

    const timer = setTimeout(() => {
      trackEvent("landing_auto_redirect", { to: "/production-kpi" });
      router.replace("/production-kpi");
    }, 4000);

    return () => clearTimeout(timer);
  }, [router]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-slate-50 px-6">
      <h1 className="text-center text-4xl font-bold text-slate-900">EGINA WELL STATUS</h1>
      <p className="max-w-xl text-center text-slate-600">
        Loading dashboard. You will be redirected automatically.
      </p>
    </div>
  );
}