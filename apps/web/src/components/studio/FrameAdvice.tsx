"use client";

import type { StudioMat, StudioMoulding } from "@framequote/types";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { averageColour } from "@/lib/average-colour";
import { adviseFrames } from "@/lib/frame-advice";
import { apiFetch } from "@/lib/client-api";

type AiSuggestion = { mouldingId: string; matId: string | null; reason: string };

/** Shrinks the picture to about 768 px as a JPEG, so it is small enough to send. */
async function shrink(src: string): Promise<string> {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = src;
  await img.decode();
  const scale = Math.min(1, 768 / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8);
}

type Props = {
  art: string;
  mouldings: StudioMoulding[];
  mats: StudioMat[];
  onPick: (mouldingId: string, matId: string) => void;
};

/** Suggests three frames that suit the picture in the preview and the colour of the customer's wall. */
export function FrameAdvice({ art, mouldings, mats, onPick }: Props) {
  const [pictureHex, setPictureHex] = useState<string>();
  const [wallHex, setWallHex] = useState("#e9e2d6");
  const [error, setError] = useState<string>();
  const [ai, setAi] = useState<AiSuggestion[]>();
  const [aiState, setAiState] = useState<"idle" | "loading" | "failed">("idle");

  const currentArt = useRef(art);

  async function askAi() {
    setAiState("loading");
    setAi(undefined);
    try {
      const image = await shrink(art);
      const r = await apiFetch<{ suggestions: AiSuggestion[] }>("/ai/frame-advice", { method: "POST", json: { image, wallHex } });
      if (currentArt.current !== art) return; // the customer changed the picture while waiting
      setAi(r.suggestions);
      setAiState("idle");
    } catch {
      if (currentArt.current === art) setAiState("failed"); // fall back to the colour rules below
    }
  }

  useEffect(() => {
    let stale = false; // a slow answer for an older picture must not win
    setError(undefined);
    currentArt.current = art;
    setAi(undefined); // the old advice was for the old picture
    setAiState("idle");
    averageColour(art)
      .then((hex) => !stale && setPictureHex(hex))
      .catch((e: Error) => !stale && setError(e.message));
    return () => {
      stale = true;
    };
  }, [art]);

  async function readWall(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setError(undefined);
    try {
      setWallHex(await averageColour(url));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  return (
    <details className="rounded-card border border-border bg-surface p-4">
      <summary className="cursor-pointer font-medium">✨ Not sure? Get frame advice</summary>
      <p className="mt-2 text-sm text-muted">We look at the colours of your picture and your wall.</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm">
        <label className="flex items-center gap-2 font-medium">
          Wall colour
          <input
            type="color"
            value={wallHex}
            onChange={(e) => setWallHex(e.target.value)}
            className="h-10 w-14 cursor-pointer rounded-lg border border-muted bg-surface p-1"
          />
        </label>
        <label className="inline-flex min-h-10 cursor-pointer items-center underline focus-within:outline-2">
          Or take it from a photo of your wall
          <input type="file" accept="image/*" className="sr-only" onChange={readWall} />
        </label>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={askAi}
          disabled={aiState === "loading"}
          className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-white transition hover:-translate-y-0.5 disabled:opacity-60"
        >
          {aiState === "loading" ? "Asking AI…" : "Ask AI"}
        </button>
        <span className="text-xs text-muted">Your picture is sent to an AI service to get this advice.</span>
      </div>
      {ai && (
        <ul className="mt-3 grid gap-2" aria-live="polite" aria-label="AI suggestions">
          {ai.map((s) => {
            const moulding = mouldings.find((m) => m.id === s.mouldingId);
            const mat = mats.find((m) => m.id === s.matId);
            if (!moulding) return null;
            return (
              <li key={s.mouldingId}>
                <button
                  type="button"
                  onClick={() => onPick(moulding.id, mat?.id ?? "")}
                  className="flex w-full items-center gap-3 rounded-card border border-primary p-3 text-left hover:bg-primary/5"
                >
                  <span aria-hidden="true" className="size-10 shrink-0 border-[6px]" style={{ borderColor: moulding.swatch.base, backgroundColor: mat?.hex }} />
                  <span className="text-sm">
                    <b className="block">AI pick: {moulding.name}{mat && ` with ${mat.name} mat`}</b>
                    <span className="text-muted">{s.reason}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {aiState === "failed" && (
        <p role="status" className="mt-2 text-sm text-muted">AI advice is not available right now. These suggestions use simple colour rules, not AI.</p>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
      {pictureHex && (
        <ul className="mt-3 grid gap-2" aria-live="polite">
          {adviseFrames(pictureHex, wallHex, mouldings, mats).map(({ moulding, mat, reason }) => (
            <li key={moulding.id}>
              <button
                type="button"
                onClick={() => onPick(moulding.id, mat?.id ?? "")}
                className="flex w-full items-center gap-3 rounded-card border border-border p-3 text-left hover:border-primary"
              >
                <span
                  aria-hidden="true"
                  className="size-10 shrink-0 border-[6px]"
                  style={{ borderColor: moulding.swatch.base, backgroundColor: mat?.hex }}
                />
                <span className="text-sm">
                  <b className="block">{moulding.name}{mat && ` with ${mat.name} mat`}</b>
                  <span className="text-muted">{reason}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}
