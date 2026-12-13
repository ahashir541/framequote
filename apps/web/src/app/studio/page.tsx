import type { Metadata } from "next";
import { Suspense } from "react";
import { Studio } from "@/components/studio/Studio";

export const metadata: Metadata = { title: "Design your frame" };

export default function StudioPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="font-heading text-3xl">Custom Frame Studio</h1>
      <p className="mt-1 text-muted">Choose your size and materials. The price updates as you go.</p>
      <Suspense>
        <Studio />
      </Suspense>
    </main>
  );
}
