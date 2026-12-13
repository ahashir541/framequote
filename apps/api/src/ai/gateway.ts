/*
  Talks to a vision model through Vercel AI Gateway.
  The gateway speaks the OpenAI chat format, so a plain fetch is enough (no extra library).
  Docs: https://vercel.com/docs/ai-gateway
*/

export type AskAi = (prompt: string, imageDataUrl: string) => Promise<string>;

export class AiUnavailable extends Error {
  name = "AiUnavailable";
}

const URL = "https://ai-gateway.vercel.sh/v1/chat/completions";

export const askGateway: AskAi = async (prompt, imageDataUrl) => {
  const key = process.env.AI_GATEWAY_API_KEY;
  const model = process.env.AI_GATEWAY_MODEL;
  if (!key || !model) throw new AiUnavailable("AI advice is not set up on this server.");

  const res = await fetch(URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(20_000), // give up after 20 seconds
    body: JSON.stringify({
      model,
      response_format: { type: "json_object" },
      max_tokens: 600,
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
