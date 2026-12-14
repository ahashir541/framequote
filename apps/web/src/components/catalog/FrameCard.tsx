import { ShopLink } from "@/components/shop/ShopContext";
import { Badge } from "@/components/ui/Badge";
import type { FrameProduct } from "@framequote/types";
import { formatPKR } from "@/lib/format";
import { FramePhoto } from "./FramePhoto";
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
      <div className="relative rounded-card bg-stage p-[12%] transition-colors group-hover:bg-stage-hover">
        {frame.photoUrl ? <FramePhoto frame={frame} /> : <FramePreview frame={frame} artwork={artwork} />}
        {frame.bestSeller && (
          <Badge variant="gold" className="absolute top-2 left-2">
            Best seller
          </Badge>
        )}
      </div>
      <Heading className="mt-3 font-display text-lg leading-snug font-semibold">
        {/* The ::after makes the whole card clickable */}
        <ShopLink href={`/frames/${frame.slug}`} className="rounded-sm after:absolute after:inset-0 after:content-['']">
          {frame.name}
        </ShopLink>
      </Heading>
      <p className="text-sm text-muted">
        <span className="capitalize">{frame.material}</span> · {frame.faceWidthMm} mm face
      </p>
      <p className="mt-1 font-semibold">From {formatPKR(frame.fromPricePaisa)}</p>
    </article>
  );
}
