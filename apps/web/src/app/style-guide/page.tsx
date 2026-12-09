import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";

// A page for reviewers: it shows every design token and UI component in one place.
export const metadata: Metadata = {
  title: "Style guide · FrameQuote",
  robots: { index: false }, // internal page, keep it out of search results
};

const colours = [
  { name: "Paper", className: "bg-paper", hex: "#FAF7F2", use: "Page background" },
  { name: "Ink", className: "bg-ink", hex: "#1F1A17", use: "Text" },
  { name: "Walnut", className: "bg-walnut", hex: "#5B3A29", use: "Primary buttons, links" },
  { name: "Antique gold", className: "bg-gold", hex: "#C9A227", use: "Accents only (not text)" },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={title} className="border-t border-border py-10">
      <h2 id={title} className="font-display text-2xl font-semibold">
        {title}
      </h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}

export default function StyleGuidePage() {
  return (
    <div className="mx-auto max-w-page px-gutter py-10">
      <h1 className="font-display text-4xl font-semibold">Style guide</h1>
      <p className="mt-3 max-w-2xl text-muted">
        Every colour, font and component of the FrameQuote design system. Switch your device to dark mode to
        see the dark theme.
      </p>

      <Section title="Colours">
        <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {colours.map((colour) => (
            <li key={colour.name}>
              <div className={`${colour.className} h-20 rounded-card border border-border`} />
              <p className="mt-2 font-medium">{colour.name}</p>
              <p className="text-sm text-muted">
                {colour.hex} · {colour.use}
              </p>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Typography">
        <div className="flex flex-col gap-4">
          <p className="font-display text-4xl font-semibold sm:text-5xl">Playfair Display heading</p>
          <p className="font-display text-3xl">Frames made to measure</p>
          <p className="max-w-2xl text-lg">
            Inter is used for all interface text. Choose your artwork size, mat, moulding and glass, and see the
            exact price before you order.
          </p>
          <p className="text-sm text-muted">Muted text for hints and secondary details.</p>
          <p lang="ur" dir="rtl" className="font-urdu text-2xl leading-loose">
            اپنی پسند کا فریم بنائیں
          </p>
        </div>
      </Section>

      <Section title="Buttons">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button disabled>Disabled</Button>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button size="sm">Small</Button>
          <Button size="md">Medium</Button>
          <Button size="lg">Large</Button>
        </div>
      </Section>

      <Section title="Badges">
        <div className="flex flex-wrap gap-2">
          <Badge>Neutral</Badge>
          <Badge variant="primary">Confirmed</Badge>
          <Badge variant="gold">Best seller</Badge>
          <Badge variant="success">Delivered</Badge>
          <Badge variant="danger">Cancelled</Badge>
        </div>
      </Section>

      <Section title="Cards">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card>
            <Badge variant="gold">Best seller</Badge>
            <h3 className="mt-3 font-display text-xl font-semibold">Golden Crystal</h3>
            <p className="mt-1 text-sm text-muted">1.5 in face · gloss gold finish</p>
            <p className="mt-3 font-semibold">From Rs 2,450</p>
          </Card>
          <Card>
            <h3 className="font-display text-xl font-semibold">Walnut Classic</h3>
            <p className="mt-1 text-sm text-muted">1 in face · natural walnut</p>
            <Button variant="secondary" size="sm" className="mt-4">
              Customise
            </Button>
          </Card>
          <Card>
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="mt-3 h-4 w-1/2" />
            <Skeleton className="mt-6 h-10 w-full" />
          </Card>
        </div>
      </Section>

      <Section title="Inputs">
        <div className="grid max-w-xl gap-5">
          <Input label="Full name" placeholder="e.g. Ayesha Khan" autoComplete="name" />
          <Input label="Phone" type="tel" placeholder="03XX-XXXXXXX" hint="We send order updates to this number." />
          <Input label="Order code" defaultValue="FQ-10" error="Order codes look like FQ-1042." />
        </div>
      </Section>

      <Section title="Skeleton">
        <div className="flex max-w-md flex-col gap-3">
          <Skeleton className="h-40 w-full rounded-card" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      </Section>
    </div>
  );
}
