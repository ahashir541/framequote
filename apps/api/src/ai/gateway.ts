/*
  Talks to a vision model through any service that speaks the OpenAI chat format.
  That format is simple, so a plain fetch is enough (no extra library).
  AI_GATEWAY_URL says which service. We use Groq, because its free plan needs no card.
  Without it we use Vercel AI Gateway.
  Docs: https://console.groq.com/docs/vision and https://vercel.com/docs/ai-gateway
*/

export type AskAi = (prompt: string, imageDataUrl: string) => Promise<string>;

export class AiUnavailable extends Error {
  name = "AiUnavailable";
}

const VERCEL_URL = "https://ai-gateway.vercel.sh/v1";

export const askGateway: AskAi = async (prompt, imageDataUrl) => {
  const key = process.env.AI_GATEWAY_API_KEY;
  const model = process.env.AI_GATEWAY_MODEL;
  if (!key || !model) throw new AiUnavailable("AI advice is not set up on this server.");

  const res = await fetch(`${process.env.AI_GATEWAY_URL || VERCEL_URL}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(20_000), // give up after 20 seconds
    body: JSON.stringify({
      model,
      response_format: { type: "json_object" },
      reasoning_effort: "low", // a short think is enough, and the customer is waiting
      max_tokens: 1500, // thinking counts too, so a smaller limit could cut the answer
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            { type: "image_url", image_url: { url: imageDataUrl } },
          ],
        },
      ],
    }),
  });
  if (!res.ok) throw new AiUnavailable(`AI service answered ${res.status}.`);
  const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const text = body.choices?.[0]?.message?.content;
  if (!text) throw new AiUnavailable("AI service sent an empty answer.");
  return text;
};
