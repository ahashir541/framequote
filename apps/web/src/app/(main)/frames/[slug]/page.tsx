import { ShopLink } from "@/components/shop/ShopContext";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FrameGallery } from "@/components/catalog/FrameGallery";
import { SizePicker } from "@/components/catalog/SizePicker";
import { Badge } from "@/components/ui/Badge";
import { getProduct } from "@/lib/api";
import { capitalise, mmToInchesLabel } from "@/lib/format";

type FramePageProps = {
  // In Next.js 15 route params arrive as a Promise.
  params: Promise<{ slug: string; shop?: string }>;
};

/** The frame in the address, from the shop in the address. */
async function getFrame(params: FramePageProps["params"]) {
  const { slug, shop } = await params;
  return getProduct(slug, shop);
}

export async function generateMetadata({ params }: FramePageProps): Promise<Metadata> {
  const frame = await getFrame(params);
  if (!frame) return { title: "Frame not found" };
  return { title: `${frame.name} frame`, description: frame.description };
}

// /frames/<slug>: one frame from the API with its gallery, specs, sizes and quantity prices.
export default async function FramePage({ params }: FramePageProps) {
  const frame = await getFrame(params);
  if (!frame) notFound(); // shows the 404 page for an unknown slug

  const specs = [
    ...(frame.code ? [{ term: "Code", value: frame.code }] : []),
    { term: "Face width", value: `${frame.faceWidthMm} mm (${mmToInchesLabel(frame.faceWidthMm)})` },
    { term: "Depth", value: `${frame.depthMm} mm (${mmToInchesLabel(frame.depthMm)})` },
    { term: "Finish", value: frame.finish },
    { term: "Material", value: capitalise(frame.material) },
    { term: "Style", value: capitalise(frame.style) },
  ];

  return (
    <div className="mx-auto max-w-page px-gutter py-6 md:py-10">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <ShopLink href="/frames" className="rounded-sm hover:underline">
          Frames
        </ShopLink>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">{frame.name}</span>
      </nav>

      <div className="mt-4 grid gap-8 md:grid-cols-2 md:gap-12">
        <FrameGallery frame={frame} />

        <div>
          {frame.bestSeller && <Badge variant="gold">Best seller</Badge>}
          <h1 className="mt-2 font-display text-3xl font-semibold md:text-4xl">{frame.name}</h1>
          <p className="mt-3 text-muted">{frame.description}</p>

          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3 rounded-card border border-border bg-surface p-4 text-sm">
            {specs.map((spec) => (
              <div key={spec.term}>
                <dt className="text-muted">{spec.term}</dt>
                <dd className="font-medium">{spec.value}</dd>
              </div>
            ))}
          </dl>
          {frame.drawingUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={frame.drawingUrl} alt={`Size drawing of ${frame.name}`} className="mt-4 max-h-48 w-auto rounded-card border border-border bg-white" />
          )}

          <div className="mt-8">
            <SizePicker frame={frame} />
          </div>
        </div>
      </div>
    </div>
  );
}
