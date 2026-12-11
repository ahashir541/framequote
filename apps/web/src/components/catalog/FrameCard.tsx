import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import type { FrameProduct } from "@/lib/catalog-types";
import { formatPKR } from "@/lib/format";
import { startingPrice } from "@/lib/mock-catalog";
import { FramePreview } from "./FramePreview";

type FrameCardProps = {
  frame: FrameProduct;
  artwork?: number;
  /** h2 when the grid has no section heading above it, h3 when it does. */
  headingLevel?: "h2" | "h3";
};

/**
 * One frame in a grid. The whole card is a single link, so it is one
 * Tab stop for keyboard users, and the link text is the frame's name.
 */
export function FrameCard({ frame, artwork = 0, headingLevel: Heading = "h3" }: FrameCardProps) {
  return (
    <article className="group relative flex flex-col">
      <div className="rounded-card bg-stage p-[12%] transition-colors group-hover:bg-stage-hover">
        <FramePreview frame={frame} artwork={artwork} />
      </div>
      <div className="mt-3 flex items-start justify-between gap-2">
        <Heading className="font-display text-lg leading-snug font-semibold">
          {/* The ::after makes the whole card clickable */}
          <Link href={`/frames/${frame.slug}`} className="rounded-sm after:absolute after:inset-0 after:content-['']">
            {frame.name}
          </Link>
        </Heading>
        {frame.bestSeller && <Badge variant="gold">Best seller</Badge>}
      </div>
      <p className="text-sm text-muted">
        <span className="capitalize">{frame.material}</span> · {frame.faceWidthMm} mm face
      </p>
      <p className="mt-1 font-semibold">From {formatPKR(startingPrice(frame))}</p>
    </article>
  );
}
