// AI coach: Round insight at the end of a game, and the Couple Report built
// from the couple's saved answer history.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { CONTENT_RULES, errorResponse, generateJson, json } from "../_shared/coach-ai.ts";

const PERSONAS: Record<string, string> = {
  freaky: "a playful intimacy coach: fun, flirty and lighthearted",
  real_talk: "a relationship depth counselor: warm, thoughtful and genuinely curious",
  love_drunk: "a romance guide: romantic, dreamy and celebratory of love",
  winter: "a romance guide: cozy, nostalgic and gently playful",
};

const DEPTH: Record<string, string> = {
  brief: "Be brief: exactly 1 insight paragraph of 2-3 sentences.",
  standard: "Standard depth: 2 short insight paragraphs.",
  deep: "Go deep: 3-4 insight paragraphs that explore the dynamics underneath the answers.",
};

const AnswerSchema = z.object({ name: z.string().max(60), text: z.string().max(1500) });
const BodySchema = z.object({
  mode: z.enum(["round", "report"]),
  depth: z.enum(["brief", "standard", "deep"]).default("standard"),
  deckId: z.string().max(40).optional(),
  items: z
    .array(z.object({ question: z.string().max(600), answers: z.array(AnswerSchema).max(2) }))
    .max(30)
    .optional(),
});

const OUTPUT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["tag", "themes", "sections", "tryThis"],
  properties: {
    tag: { type: "string", description: "A one-word tag line for the mood, e.g. Playful" },
    themes: { type: "array", items: { type: "string" }, description: "2 to 4 short themes" },
    sections: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["heading", "body"],
        properties: {
          heading: { type: "string", description: "Short heading, or an empty string for a plain paragraph" },
          body: { type: "string" },
        },
      },
    },
    tryThis: { type: "string", description: "One concrete suggestion the couple can try" },
  },
};

interface CoachOutput {
  tag: string;
  themes: string[];
  sections: { heading: string; body: string }[];
  tryThis: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Please sign in" }, 401);
    const supabase = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_ANON_KEY") ?? "", {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return json({ error: "Please sign in" }, 401);

    const parsed = BodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
    const { mode, depth, deckId, items } = parsed.data;

    const persona = PERSONAS[deckId ?? ""] ?? PERSONAS.real_talk;
    const layout =
      "Return: tag (ONE word), themes (2-4 short themes), sections (the insight paragraphs), and tryThis (one concrete suggestion).";

    if (mode === "round") {
      const answered = (items ?? []).filter((i) => i.answers.length > 0);
      if (answered.length === 0) return json({ error: "Answer a few cards first to get a Round insight." });
      const transcript = answered
        .map((i, n) => `${n + 1}. ${i.question}\n${i.answers.map((a) => `   ${a.name}: ${a.text}`).join("\n")}`)
        .join("\n");
      const result = await generateJson<CoachOutput>({
        name: "round_insight",
        schema: OUTPUT_SCHEMA,
        system:
          `You are ${persona}. You just watched a couple play a round of a card game and you give them a Round insight. ` +
          `${CONTENT_RULES} ${DEPTH[depth]} Leave every section heading empty. ${layout}`,
        user: `Here is the round:\n${transcript}`,
      });
      return json(result);
    }

    // Couple Report: saved history (yours and your linked partner's) plus two-device sessions.
    const [history, sessionResponses] = await Promise.all([
      supabase
        .from("answer_history")
        .select("user_id, player_name, question, answer, created_at")
        .order("created_at", { ascending: false })
        .limit(120),
      supabase
        .from("session_responses")
        .select("user_id, card_id, choice, response_text, created_at")
        .order("created_at", { ascending: false })
        .limit(120),
    ]);
    if (history.error) throw history.error;

    const lines: string[] = (history.data ?? []).map(
      (r) => `${r.player_name || (r.user_id === user.id ? "Me" : "Partner")} | ${r.question} => ${r.answer}`,
    );

    const responses = sessionResponses.data ?? [];
    if (responses.length > 0) {
      const ids = [...new Set(responses.map((r) => r.card_id))];
      const { data: cards } = await supabase.from("cards").select("id, text, choice_a, choice_b").in("id", ids);
      const byId = new Map((cards ?? []).map((c) => [c.id, c]));
      for (const r of responses) {
        const card = byId.get(r.card_id);
        if (!card) continue;
        const answer = r.response_text || (r.choice === "A" ? card.choice_a : r.choice === "B" ? card.choice_b : r.choice);
        if (answer) lines.push(`${r.user_id === user.id ? "Me" : "Partner"} | ${card.text} => ${answer}`);
      }
    }

    if (lines.length < 6) {
      return json({ error: "Play a few more rounds together first. The report needs at least 6 saved answers." });
    }

    const result = await generateJson<CoachOutput>({
      name: "couple_report",
      schema: OUTPUT_SCHEMA,
      system:
        `You are a warm, thoughtful relationship coach writing a monthly Couple Report from a couple's saved answers. ` +
        `${CONTENT_RULES} ${DEPTH[depth]} Use exactly these four sections, with these headings, in this order: ` +
        `"Patterns you share", "Where you differ", "What you value", "This month's growth opportunity" (one opportunity only). ` +
        `Base everything on the answers given; do not invent facts. ${layout}`,
      user: `Saved answers, newest first (who | question => answer):\n${lines.slice(0, 160).join("\n").slice(0, 24000)}`,
    });
    return json(result);
  } catch (error) {
    return errorResponse(error);
  }
});
