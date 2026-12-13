"use client";

import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { FramedArt, outerSize, type FrameLook } from "./FramedArt";

/*
  LIVE WALL PREVIEW
  The customer uploads a photo of their own wall with an A4 sheet taped to it.
  They drag and resize the dashed A4 box over the sheet. A4 is exactly 210 x 297 mm,
  so we now know how many pixels one millimetre is in their photo, and the frame is
  drawn at its TRUE size on their wall. Without a photo we use a sample wall that
  is 3 metres wide.
*/

const A4 = { w: 210, h: 297 };
const SAMPLE_WALL_MM = 3000;

type Box = { x: number; y: number }; // top-left, as % of the stage

export function WallPreview({ look }: { look: FrameLook }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [photo, setPhoto] = useState<string>();
  const [a4Width, setA4Width] = useState(8); // A4 box width, % of the stage
  const [a4, setA4] = useState<Box>({ x: 8, y: 40 });
  const [frame, setFrame] = useState<Box>({ x: 38, y: 18 });

  // Millimetres -> % of stage width.
  const mmToPct = photo ? a4Width / A4.w : 100 / SAMPLE_WALL_MM;
  const outer = outerSize(look);
  const frameWidthPct = outer.w * mmToPct;

  function drag(setter: (b: Box) => void, start: Box) {
    return (e: ReactPointerEvent) => {
      const stage = stageRef.current!.getBoundingClientRect();
      const sx = e.clientX;
      const sy = e.clientY;
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
      const move = (ev: PointerEvent) =>
        setter({
          x: start.x + ((ev.clientX - sx) / stage.width) * 100,
          y: start.y + ((ev.clientY - sy) / stage.height) * 100,
        });
      const up = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
    };
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        ref={stageRef}
        className="relative w-full overflow-hidden rounded-card border border-border select-none touch-none"
        style={{
          aspectRatio: "4 / 3",
          background: photo
            ? `center / cover no-repeat url(${photo})`
            : "linear-gradient(#e9e2d6 0 78%, #b89b7a 78% 80%, #8c6f52 80%)",
        }}
      >
        {!photo && (
          // A simple sofa so the sample wall has a sense of scale (sofa = 2 m wide, 85 cm tall).
          <div
            aria-hidden
            className="absolute rounded-t-3xl"
            style={{ left: "16.7%", width: `${2000 * mmToPct}%`, bottom: "20%", height: `${(850 * mmToPct * 4) / 3}%`, background: "#6b7d74" }}
          />
        )}

        {photo && (
          <div
            role="slider"
            aria-label="A4 sheet marker: drag it over the A4 sheet in your photo"
            aria-valuenow={a4Width}
            tabIndex={0}
            onPointerDown={drag(setA4, a4)}
            className="absolute cursor-move border-2 border-dashed border-accent bg-white/30 text-[10px] font-bold text-fg grid place-items-center"
            style={{ left: `${a4.x}%`, top: `${a4.y}%`, width: `${a4Width}%`, aspectRatio: `${A4.w} / ${A4.h}` }}
          >
            A4
          </div>
        )}

        <div
          onPointerDown={drag(setFrame, frame)}
          className="absolute cursor-grab active:cursor-grabbing"
          style={{ left: `${frame.x}%`, top: `${frame.y}%`, width: `${frameWidthPct}%` }}
          aria-label="Your frame. Drag it to move it on the wall."
        >
          <FramedArt look={look} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label className="inline-flex h-10 cursor-pointer items-center rounded-full border border-primary px-4 font-medium text-primary hover:bg-primary/10">
          {photo ? "Change wall photo" : "Upload a photo of your wall"}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) setPhoto(URL.createObjectURL(file));
            }}
          />
        </label>
        {photo && (
          <>
            <label className="flex items-center gap-2">
              A4 marker size
              <input type="range" min={2} max={40} step={0.2} value={a4Width} onChange={(e) => setA4Width(Number(e.target.value))} />
            </label>
            <button type="button" className="text-muted underline" onClick={() => setPhoto(undefined)}>
              Use sample wall
            </button>
          </>
        )}
      </div>
      <p className="text-sm text-muted">
        {photo
          ? "Tape an A4 sheet to your wall before taking the photo, then drag and resize the dashed A4 box over it. Your frame is now shown at its real size."
          : "Sample wall, 3 m wide, with a 2 m sofa. Outer frame size: "}
        {!photo && `${(outer.w / 25.4).toFixed(1)} × ${(outer.h / 25.4).toFixed(1)} in.`}
      </p>
    </div>
  );
}
