import { requireOwner } from "@/lib/auth";
import { answerCoach } from "@/lib/coach";
import { clampToday } from "@/lib/dates";
import { error, json, readJson } from "@/lib/http";
import { loadState } from "@/lib/store";
import { asString } from "@/lib/validate";

async function enhanceWithModel(question: string, grounded: string) {
  const key =
    process.env.COACH_API_KEY?.trim() ||
    process.env.OPENAI_API_KEY?.trim() ||
    process.env.XAI_API_KEY?.trim() ||
    "";
  if (!key) return null;
  const endpoint = process.env.XAI_API_KEY?.trim()
    ? "https://api.x.ai/v1/chat/completions"
    : "https://api.openai.com/v1/chat/completions";
  const model = process.env.XAI_API_KEY?.trim() ? "grok-4" : "gpt-4o-mini";
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      messages: [
        {
          role: "system",
          content:
            "You are a cautious hypermobility-aware PT coach for an APT stability log. Use only the grounded notes. Do not diagnose. Tell the user to stop if anything tingles, numbs, or pops. Keep the answer short.",
        },
        {
          role: "user",
          content: `Question: ${question}\n\nGrounded notes:\n${grounded}`,
        },
      ],
    }),
  });
  if (!response.ok) return null;
  const data = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const text = data.choices?.[0]?.message?.content?.trim();
  return text || null;
}

export async function POST(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;

  try {
    const body = (await readJson(request)) as Record<string, unknown>;
    const today = clampToday(typeof body.today === "string" ? body.today : null);
    const question = asString(body.question, 400) || "What should I do today?";
    const state = await loadState(owner.ownerKey, today, {
      name: owner.identity.name,
      simulated: owner.identity.simulated,
    });
    const answer = answerCoach(state, question);
    const grounded = [answer.title, answer.summary, ...answer.points, answer.safety].join("\n");
    let enhanced: string | null = null;
    try {
      enhanced = await enhanceWithModel(question, grounded);
    } catch {
      enhanced = null;
    }
    return json({ answer, enhanced });
  } catch (err) {
    console.error("coach_failed", err instanceof Error ? err.message : "unknown");
    return error("Could not build a coaching answer", 500);
  }
}
