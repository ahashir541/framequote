import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import type { CatalogSource } from "../catalog/source.js";
import { askGateway, type AskAi } from "./gateway.js";

/*
  AI FRAME ADVICE
  1. The browser sends a small picture (base64) and, if it likes, the wall colour.
  2. We load THIS shop's own frames and mats. We never trust a list from the browser.
  3. We ask a vision model for up to 3 suggestions as JSON.
  4. We check the answer with Zod and drop any id this shop does not have.
  The picture is never saved or logged.
*/

// About 700 KB of base64, so the whole JSON stays under the 1 MB body limit.
const MAX_IMAGE_CHARS = 700_000;

const AdviceRequest = z
  .object({
    image: z
      .string()
      .regex(/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/, "Send a JPEG or PNG picture")
      .max(MAX_IMAGE_CHARS, "Picture is too big. Please use a smaller one."),
    wallHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  })
  .strict();

const AiAnswer = z.object({
  suggestions: z
    .array(z.object({ mouldingId: z.string(), matId: z.string().nullable(), reason: z.string().max(300) }))
    .max(10),
});

/** Reads the JSON in the AI's answer, also when the AI writes ```json or a few words around it. */
function readJson(text: string): unknown {
  return JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
}

export function aiRouter(catalog: CatalogSource, askAi: AskAi = askGateway) {
  const router = Router();

  const limiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 10, // about 10 requests per hour per IP, because each one costs money
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many AI requests. Please try again in an hour." },
  });

  router.post("/ai/frame-advice", limiter, async (req, res) => {
    const parsed = AdviceRequest.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid request" });
    const { image, wallHex } = parsed.data;

    const [products, mats] = await Promise.all([catalog.listProducts(), catalog.listMats()]);
    const frames = products.filter((p) => p.active).map(({ id, name, colour }) => ({ id, name, colour }));
    const matList = mats.filter((m) => m.active).map(({ id, name, hex }) => ({ id, name, hex }));

    const prompt = [
      "You are an expert picture framer. Look at the customer's picture.",
      wallHex ? `Their wall colour is ${wallHex}.` : "The wall colour is unknown.",
      "Choose up to 3 frames, and a mat for each if it helps, ONLY from these lists.",
      `Frames: ${JSON.stringify(frames)}`,
      `Mats: ${JSON.stringify(matList)}`,
      'Answer with JSON only: {"suggestions":[{"mouldingId":"...","matId":"... or null","reason":"one short sentence"}]}',
    ].join("\n");

    let answer: z.infer<typeof AiAnswer>;
    try {
      answer = AiAnswer.parse(readJson(await askAi(prompt, image)));
    } catch (e) {
      // No key, timeout, a bad answer: the studio then shows the colour-rule advice instead.
      const message = e instanceof Error && e.name === "AiUnavailable" ? e.message : "AI advice is not available right now.";
      return res.status(503).json({ error: message });
    }

    const frameIds = new Set(frames.map((f) => f.id));
    const matIds = new Set(matList.map((m) => m.id));
    const suggestions = answer.suggestions
      .filter((s) => frameIds.has(s.mouldingId)) // drop frames this shop does not sell
      .map((s) => ({ ...s, matId: s.matId && matIds.has(s.matId) ? s.matId : null }))
      .slice(0, 3);

    if (!suggestions.length) return res.status(503).json({ error: "AI advice is not available right now." });
    res.json({ suggestions });
  });

  return router;
}
