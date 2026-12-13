"use client";

import { ShopLink } from "@/components/shop/ShopContext";
import { useState } from "react";
import { buttonClasses } from "@/components/ui/Button";

/*
  FRAME MATCH QUIZ
  Three quick questions; each answer gives points to frame "personalities".
  The winner maps to a real moulding, mat and glass from our catalog.
*/

type Pick = "royal" | "modern" | "warm" | "fresh";

const QUESTIONS: { q: string; options: { label: string; adds: Pick }[] }[] = [
  {
    q: "What does your room feel like?",
    options: [
      { label: "🏛️ Grand drawing room", adds: "royal" },
      { label: "🖤 Clean and modern", adds: "modern" },
      { label: "🪵 Cosy and wooden", adds: "warm" },
      { label: "🌿 Light, plants, sunshine", adds: "fresh" },
    ],
  },
  {
    q: "What are you framing?",
    options: [
      { label: "🕌 Calligraphy or Ayat", adds: "royal" },
      { label: "📸 Black-and-white photo", adds: "modern" },
      { label: "👨‍👩‍👧 Family picture", adds: "warm" },
      { label: "🎨 Colourful painting or print", adds: "fresh" },
    ],
  },
  {
    q: "Where will it hang?",
    options: [
      { label: "☀️ Opposite a sunny window", adds: "fresh" },
      { label: "🛋️ Above the sofa", adds: "warm" },
      { label: "🏢 Office or shop", adds: "modern" },
      { label: "🚪 Entrance, for guests to see", adds: "royal" },
    ],
  },
];

const RESULTS: Record<Pick, { title: string; why: string; moulding: string; mat: string; glazing: string }> = {
  royal: { title: "Royal Gold", why: "Ornate gold with ivory mat makes calligraphy and formal rooms shine.", moulding: "gold", mat: "mat-ivory", glazing: "glz-anti-glare" },
  modern: { title: "Gallery Black", why: "A slim black frame with a white mat keeps the focus on the picture.", moulding: "black", mat: "mat-white", glazing: "glz-clear" },
  warm: { title: "Walnut Home", why: "Warm wood feels like family and goes with wooden furniture.", moulding: "walnut", mat: "mat-ivory", glazing: "glz-clear" },
  fresh: { title: "Natural Light", why: "Light wood with sage mat, and UV glass so sunlight never fades your art.", moulding: "natural", mat: "mat-sage", glazing: "glz-uv-acrylic" },
};

export default function QuizPage() {
  const [answers, setAnswers] = useState<Pick[]>([]);
  const step = answers.length;

  if (step === QUESTIONS.length) {
    const score = answers.reduce<Record<string, number>>((s, a) => ({ ...s, [a]: (s[a] ?? 0) + 1 }), {});
    // Ties go to the first answer, so the room question matters most.
    const winner = (Object.keys(score) as Pick[]).sort((a, b) => score[b] - score[a] || answers.indexOf(a) - answers.indexOf(b))[0];
    const r = RESULTS[winner];
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center">
        <p className="text-muted">Your frame match is</p>
        <h1 className="font-display text-4xl text-primary">{r.title}</h1>
        <p className="mt-3">{r.why}</p>
        <ShopLink href={`/studio?colour=${r.moulding}&mat=${r.mat}&glazing=${r.glazing}`} className={buttonClasses("primary", "lg", "mt-8")}>
          Open it in the studio
        </ShopLink>
        <button className="mt-4 block w-full text-sm text-muted underline" onClick={() => setAnswers([])}>Start again</button>
      </div>
    );
  }

  const { q, options } = QUESTIONS[step];
  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <p className="text-sm text-muted">Question {step + 1} of {QUESTIONS.length}</p>
      <h1 className="mt-1 font-display text-3xl">{q}</h1>
      <div className="mt-6 grid gap-3">
        {options.map((o) => (
          <button key={o.label} onClick={() => setAnswers([...answers, o.adds])} className="rounded-card border border-border bg-surface p-5 text-left text-lg hover:border-primary">
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
