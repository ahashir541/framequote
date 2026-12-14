"use client";

import { Button } from "@/components/ui/Button";

/*
  Shown when a page throws, for example when the API is not running.
  Next.js requires error pages to be client components, and gives us
  reset() to try rendering the page again.
*/
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-4 px-gutter py-section text-center">
      <h1 className="font-display text-3xl font-semibold">We couldn&apos;t load this page</h1>
      <p className="text-muted">Our frame list is not answering right now. Please try again in a moment.</p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
