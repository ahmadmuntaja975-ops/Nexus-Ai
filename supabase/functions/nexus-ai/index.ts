
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...cors,
      "Content-Type": "application/json",
    },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: cors });
  }

  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  try {
    const token = req.headers.get("Authorization") || "";

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!
    );

    const { data, error } = await supabase.auth.getUser(
      token.replace(/^Bearer /i, "")
    );

    if (error || !data.user) {
      return json({ error: "Unauthorized" }, 401);
    }

    const { messages } = await req.json();

    if (
      !Array.isArray(messages) ||
      messages.length === 0 ||
      messages.length > 100 ||
      messages.some(
        (m) =>
          !m ||
          !["user", "assistant"].includes(m.role) ||
          typeof m.content !== "string" ||
          m.content.length > 12000
      )
    ) {
      return json({ error: "Invalid messages" }, 400);
    }

    const key = Deno.env.get("GEMINI_API_KEY");

    if (!key) {
      return json({ error: "Gemini API key missing" }, 503);
    }

    const contents = messages.slice(-15).map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

    if (contents[0]?.role === "model") {
      contents.shift();
    }

    const model = "gemini-3.1-flash-lite";

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": key,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [
              {
                text: `You are NEXUS AI, a professional personal
knowledge and learning assistant.

Help users with programming, artificial intelligence,
education, mathematics, quizzes, flashcards,
summaries and problem solving.

Provide accurate, clear and structured answers.
Respond in the user's preferred language.
Acknowledge uncertainty and never invent facts.
When asked for code, provide useful examples.`,
              },
            ],
          },

          contents,

          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 4096,
          },
        }),
      }
    );

    if (!response.ok) {
      console.error("Gemini status:", response.status);

      if (response.status === 429) {
        return json({
          error: "Free API limit reached. Try again later."
        }, 429);
      }

      return json({
        error: "Gemini request failed: " + response.status
      }, 502);
    }

    const result = await response.json();

    const reply = result.candidates?.[0]?.content?.parts
    .filter((part: { thought?: boolean }) => !part.thought)
    .map((part: { text?: string }) => part.text || "")
      ?.join("\n")
      ?.trim();

    if (!reply) {
      return json({ error: "No AI response received" }, 502);
    }

    return json({ reply });

     } catch {
    console.error("Nexus AI request failed");

    return json({
      error: "Something went wrong. Please try again."
    }, 500);
  }
});
