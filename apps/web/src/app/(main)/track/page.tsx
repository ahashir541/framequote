import type { Metadata } from "next";
import { TrackForm } from "@/components/track/TrackForm";

export const metadata: Metadata = { title: "Track your order" };

type TrackPageProps = { searchParams: Promise<{ code?: string | string[] }> };

/** Links such as /track?code=FQ-1001 fill in the order number. The phone is never put in a link. */
export default async function TrackPage({ searchParams }: TrackPageProps) {
  const { code } = await searchParams;

  return (
    <div className="mx-auto max-w-xl px-gutter py-10">
      <h1 className="font-display text-3xl font-semibold">Track your order</h1>
      <p className="mt-2 text-muted">Enter your order number and the phone number you ordered with.</p>
      <TrackForm defaultCode={typeof code === "string" ? code : ""} />
    </div>
  );
}
