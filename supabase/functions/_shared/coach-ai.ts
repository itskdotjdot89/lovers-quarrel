// Shared AI helper for the coach and date-idea functions.
// Uses the Lovable AI Gateway (the same gateway and LOVABLE_API_KEY the
// existing analyze-response function uses), through its SDK.
import { GatewayError, streamResponse } from "npm:@lovable.dev/ai-gateway@0.3.8";
import type {} from "./ai-gateway/models.d.ts";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

/** Ask the model for JSON matching `schema` and return the parsed object. */
export async function generateJson<T>(opts: {
  system: string;
  user: string;
  name: string;
  schema: Record<string, unknown>;
}): Promise<T> {
  const stream = await streamResponse({
    model: "openai/gpt-6-astra",
    input: [
      { role: "system", content: opts.system },
      { role: "user", content: opts.user },
    ],
    text: { format: { type: "json_schema", name: opts.name, schema: opts.schema, strict: true } },
  });
  let text = "";
  for await (const event of stream) {
    if (event.type === "response.output_text.delta") text += event.delta;
  }
  return JSON.parse(text) as T;
}

/** Turn a failure into a safe response for the app. */
export function errorResponse(error: unknown) {
  if (error instanceof GatewayError) {
    console.error("AI gateway error", JSON.stringify(error.toJSON()));
    if (error.code === "payment_required") return json({ error: "AI credits have run out. Please try again later." }, 402);
    if (error.code === "rate_limited") return json({ error: "The coach is busy. Please try again in a minute." }, 429);
    return json({ error: "The coach could not answer right now. Please try again." }, 502);
  }
  console.error("Function error", error);
  return json({ error: error instanceof Error ? error.message : "Unknown error" }, 500);
}

export const CONTENT_RULES =
  "The app is rated 17+. Keep everything suggestive at most: flirty and warm, never sexually explicit or graphic. " +
  "Be supportive and non-judgmental. Never give medical, legal or clinical advice. Write in plain, warm English.";
