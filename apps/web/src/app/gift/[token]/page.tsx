"use client";

import { use, useEffect, useState } from "react";
import { apiFetch } from "@/lib/client-api";

type Gift = { from: string; to: string; message: string; photo?: string };

/** What opens when someone scans the QR sticker on the back of a gifted frame. */
export default function GiftPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [gift, setGift] = useState<Gift>();
  const [error, setError] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    apiFetch<Gift>(`/gifts/${encodeURIComponent(token)}`).then(setGift).catch(() => setError(true));
  }, [token]);

  if (error) return <main className="p-12 text-center">This gift link is not valid.</main>;
  if (!gift) return <main className="p-12 text-center text-muted">Loading…</main>;

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center px-4 py-12 text-center">
      {!open ? (
        <button onClick={() => setOpen(true)} className="group flex flex-col items-center gap-4" aria-label="Open your gift">
          <span className="text-8xl transition-transform group-hover:scale-110 motion-safe:animate-bounce">🎁</span>
          <span className="font-heading text-2xl">{gift.to}, you have a surprise from {gift.from}</span>
          <span className="text-muted underline">Tap to open</span>
        </button>
      ) : (
        <div className="flex flex-col items-center gap-5 motion-safe:animate-[fadeIn_.8s_ease]">
          {gift.photo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={gift.photo} alt={`Photo from ${gift.from}`} className="max-h-80 rounded-card border-8 border-white shadow-xl" />
          )}
          <p className="font-heading text-2xl leading-relaxed">“{gift.message}”</p>
          <p className="text-muted">With love, {gift.from} 💛</p>
        </div>
      )}
    </main>
  );
}
