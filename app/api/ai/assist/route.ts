import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { getAuthUserId } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rateLimit";
import { toApiErrorResponse } from "@/lib/apiError";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_MODEL = "gemini-3.5-flash-lite";

type AssistAction = "improve_title" | "suggest_topics" | "improve_clarity" | "polish_reply";

export async function POST(request: Request) {
  const userId = getAuthUserId(request);
  if (!userId) {
    return NextResponse.json(
      { message: "Please sign in to use Quovra AI." },
      { status: 401 }
    );
  }

  const limit = checkRateLimit(`ai-assist:${userId}`, 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { message: `Too many AI polish requests. Please wait ${limit.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { message: "GEMINI_API_KEY is not configured." },
      { status: 503 }
    );
  }

  try {
    const reqBody = await request.json();
    const action = reqBody?.action as AssistAction;
    const title = String(reqBody?.title ?? "").trim().slice(0, 300);
    const body = String(reqBody?.body ?? "").trim().slice(0, 4000);
    const existingTopics: string[] = Array.isArray(reqBody?.topics)
      ? reqBody.topics.map((t: unknown) => String(t).trim().toLowerCase()).filter(Boolean)
      : [];
    const availableTopics: string[] = Array.isArray(reqBody?.availableTopics)
      ? Array.from(
          new Set<string>(
            reqBody.availableTopics
              .map((t: unknown) => String(t).trim().toLowerCase())
              .filter(Boolean)
          )
        ).slice(0, 40)
      : [];

    if (!["improve_title", "suggest_topics", "improve_clarity", "polish_reply"].includes(action)) {
      return NextResponse.json({ message: "Invalid assist action." }, { status: 400 });
    }

    if (action === "improve_title" && title.length < 5) {
      return NextResponse.json(
        { message: "Write a draft title first (at least 5 characters)." },
        { status: 400 }
      );
    }
    if ((action === "improve_clarity" || action === "polish_reply") && body.length < 15) {
      return NextResponse.json(
        { message: "Add a bit more text first (at least 15 characters)." },
        { status: 400 }
      );
    }
    if (action === "suggest_topics" && title.length < 4 && body.length < 10) {
      return NextResponse.json(
        { message: "Add a title or details so AI can suggest relevant topics." },
        { status: 400 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });

    let prompt = "";
    let systemInstruction = "";

    const topicsLine = existingTopics.length
      ? `\nTopics: ${existingTopics.map((t) => `#${t}`).join(" ")}`
      : "";

    if (action === "improve_title") {
      systemInstruction =
        "You rewrite draft Q&A question titles so they are clear, specific, and concise while preserving the user's exact intent. Return ONLY the improved title as plain text with no quotes, prefix, or extra explanation.";
      prompt = `Draft title: ${title}${body ? `\n\nDetails:\n${body.slice(0, 1200)}` : ""}${topicsLine}`;
    } else if (action === "suggest_topics") {
      const poolText = availableTopics.length
        ? `\nChoose ONLY from these existing Quovra topics when relevant: ${availableTopics.join(", ")}.`
        : "";
      systemInstruction = `You suggest 3 to 5 concise lowercase hyphenated topic slugs relevant to a community Q&A post.${poolText} Return ONLY a comma-separated list of slugs with no hashtags, quotes, or extra text.`;
      prompt = `Title: ${title}\nDetails: ${body.slice(0, 800)}${
        existingTopics.length ? `\nAlready selected (exclude these): ${existingTopics.join(", ")}` : ""
      }`;
    } else if (action === "polish_reply") {
      systemInstruction =
        "You polish a community member's draft reply for clarity, grammar, and readability while preserving their exact viewpoint, voice, and facts. Do not invent new advice or add filler greetings. Return only the polished reply in plain text/Markdown.";
      prompt = `${title ? `Question context: ${title}${topicsLine}\n\n` : ""}Draft reply:\n${body}`;
    } else {
      systemInstruction =
        "You polish a Q&A question's details for clarity, readability, and structure without inventing facts or changing the author's intent. Keep it concise in plain text/Markdown with no greeting or meta-commentary.";
      prompt = `${title ? `Title: ${title}\n` : ""}${topicsLine ? `${topicsLine.trim()}\n` : ""}\nDraft details:\n${body}`;
    }

    const result = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || DEFAULT_MODEL,
      contents: prompt,
      config: { systemInstruction },
    });

    const text = (result.text ?? "").trim();
    if (!text) {
      return NextResponse.json({ message: "AI returned an empty response." }, { status: 502 });
    }

    if (action === "suggest_topics") {
      const availableSet = new Set(availableTopics);
      const rawTopics = Array.from(
        new Set(
          text
            .split(/[,\n]/)
            .map((t) =>
              t
                .trim()
                .toLowerCase()
                .replace(/^#+/, "")
                .replace(/[^a-z0-9-]+/g, "-")
                .replace(/^-+|-+$/g, "")
            )
            .filter((t) => t.length >= 2 && t.length <= 32 && !existingTopics.includes(t))
        )
      );
      const topics = (
        availableTopics.length
          ? rawTopics.filter((t) => availableSet.has(t))
          : rawTopics
      ).slice(0, 5);
      return NextResponse.json({ action, topics });
    }

    const cleaned = text.replace(/^["'`]+|["'`]+$/g, "").trim();
    return NextResponse.json({ action, suggestion: cleaned });
  } catch (error) {
    return toApiErrorResponse(
      error,
      "Failed to get AI suggestion. Please try again.",
      "AI assist error"
    );
  }
}
