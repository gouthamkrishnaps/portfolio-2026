import { getPortfolioSystemPrompt } from "@/images/data/portfolioContext";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const RATE_LIMIT_WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 20;
const ipRequests = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = ipRequests.get(ip);
  if (!entry || now > entry.resetAt) {
    ipRequests.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }
  if (entry.count >= MAX_REQUESTS_PER_WINDOW) {
    return true;
  }
  entry.count += 1;
  return false;
}

export async function POST(request: Request) {
  const rawGroq = process.env.GROQ_API_KEY?.trim();
  const rawGemini = process.env.GEMINI_API_KEY?.trim();

  // Auto-detect if a Groq key (gsk_...) was pasted into GEMINI_API_KEY
  const groqKey = rawGroq || (rawGemini?.startsWith("gsk_") ? rawGemini : undefined);
  const geminiKey = rawGemini && !rawGemini.startsWith("gsk_") ? rawGemini : undefined;

  if (!groqKey && !geminiKey) {
    return Response.json(
      {
        error:
          "No AI API key configured. Add GROQ_API_KEY or GEMINI_API_KEY to your .env.local file.",
      },
      { status: 503 }
    );
  }

  const forwardedFor = request.headers.get("x-forwarded-for");
  const clientIp = forwardedFor?.split(",")[0]?.trim() || "local";
  if (isRateLimited(clientIp)) {
    return Response.json(
      { error: "Too many requests. Please wait a minute before sending another message." },
      { status: 429 }
    );
  }

  let body: { messages?: ChatMessage[] };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const rawMessages = Array.isArray(body.messages) ? body.messages : [];
  const cleanMessages = rawMessages
    .filter(
      (m): m is ChatMessage =>
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim().length > 0
    )
    .slice(-10)
    .map((m) => ({
      role: m.role,
      content: m.content.trim().slice(0, 600),
    }));

  if (cleanMessages.length === 0) {
    return Response.json({ error: "Message is required." }, { status: 400 });
  }

  // 1. Fast path: Groq (typically < 500ms) when GROQ_API_KEY is configured
  let groqError: string | null = null;
  if (groqKey) {
    const groqModels = ["openai/gpt-oss-20b", "qwen/qwen3.8-27b", "openai/gpt-oss-120b"];
    for (const groqModel of groqModels) {
      try {
        const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${groqKey}`,
          },
          signal: AbortSignal.timeout(10_000),
          body: JSON.stringify({
            model: groqModel,
            messages: [
              { role: "system", content: getPortfolioSystemPrompt() },
              ...cleanMessages,
            ],
            temperature: 0.6,
            max_tokens: 900,
            ...(groqModel.startsWith("openai/gpt-oss") ? { reasoning_effort: "low" } : {}),
          }),
        });

        if (groqRes.ok) {
          const data = await groqRes.json();
          const reply = data?.choices?.[0]?.message?.content?.trim();
          if (reply) return Response.json({ reply });
        } else {
          const errData = await groqRes.json().catch(() => null);
          groqError = errData?.error?.message || `Groq API returned status ${groqRes.status}`;
          if (groqRes.status !== 404 && groqRes.status !== 429 && groqRes.status !== 503) {
            break;
          }
        }
      } catch {
        groqError = "Groq request timed out or failed.";
      }
    }
  }

  if (!geminiKey) {
    return Response.json(
      { error: groqError || "Unable to reach the AI service right now. Please try again." },
      { status: 502 }
    );
  }

  // 2. Gemini path with strict 8s timeout per request so it never hangs for 1-2 mins
  const geminiContents = cleanMessages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  const callGemini = async (modelId: string, timeoutMs = 8_000) => {
    const cleanId = modelId.replace(/^models\//, "");
    return fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${cleanId}:generateContent?key=${encodeURIComponent(geminiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(timeoutMs),
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: getPortfolioSystemPrompt() }],
          },
          contents: geminiContents,
          generationConfig: {
            temperature: 0.6,
            maxOutputTokens: 350,
            thinkingConfig: { thinkingBudget: 0 },
          },
        }),
      }
    );
  };

  let lastError = "The AI service took too long to respond. Please try again.";
  let lastStatus = 502;

  let shouldFallback = false;
  try {
    const firstRes = await callGemini("gemini-3.8-flash", 10_000);
    if (firstRes.ok) {
      const data = await firstRes.json();
      const reply =
        data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
        "I couldn't generate a response right now. Feel free to reach out to Goutham directly via the Contact section!";
      return Response.json({ reply });
    }

    const firstErr = await firstRes.json().catch(() => null);
    lastError = firstErr?.error?.message || `Gemini API returned status ${firstRes.status}`;
    lastStatus = firstRes.status === 429 ? 429 : 502;
    shouldFallback =
      firstRes.status === 429 || firstRes.status === 503 || firstRes.status === 404;
  } catch {
    // Timeout or network hiccup on primary model -> try fallback models
    shouldFallback = true;
  }

  if (shouldFallback) {
    try {
      const listRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(geminiKey)}`,
        { signal: AbortSignal.timeout(6_000) }
      );
      if (listRes.ok) {
        const listData = await listRes.json();
        const models: { name?: string; supportedGenerationMethods?: string[] }[] =
          Array.isArray(listData?.models) ? listData.models : [];

        const fallbacks = models
          .filter((m) => {
            const name = m.name?.toLowerCase() || "";
            return (
              name.length > 0 &&
              name !== "models/gemini-3.8-flash" &&
              m.supportedGenerationMethods?.includes("generateContent") &&
              (name.includes("flash") || name.includes("gemini")) &&
              !name.includes("tts") &&
              !name.includes("image") &&
              !name.includes("audio") &&
              !name.includes("live") &&
              !name.includes("robotics") &&
              !name.includes("embedding") &&
              !name.includes("vision")
            );
          })
          .sort((a, b) => {
            const aLite = a.name?.includes("lite") ? 0 : a.name?.includes("flash") ? 1 : 2;
            const bLite = b.name?.includes("lite") ? 0 : b.name?.includes("flash") ? 1 : 2;
            return aLite - bLite;
          })
          .slice(0, 2);

        for (const m of fallbacks) {
          if (!m.name) continue;
          try {
            const res = await callGemini(m.name, 10_000);
            if (res.ok) {
              const data = await res.json();
              const reply =
                data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
                "I couldn't generate a response right now. Feel free to reach out to Goutham directly via the Contact section!";
              return Response.json({ reply });
            }
            const errData = await res.json().catch(() => null);
            lastError = errData?.error?.message || lastError;
            if (
              res.status !== 429 &&
              res.status !== 503 &&
              res.status !== 404 &&
              res.status !== 400
            ) {
              break;
            }
          } catch {
            // Try next fallback model if this one timed out
          }
        }
      }
    } catch {
      return Response.json({ error: lastError }, { status: 504 });
    }
  }

  return Response.json({ error: lastError }, { status: lastStatus });
}
