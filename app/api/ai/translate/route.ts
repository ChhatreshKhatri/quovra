import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { getAuthUserId } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rateLimit";
import { getLanguageMeta, isValidLanguageCode } from "@/lib/languages";
import { toApiErrorResponse } from "@/lib/apiError";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_MODEL = "gemini-3.5-flash-lite";

export async function POST(request: Request) {
  const userId = getAuthUserId(request);
  if (!userId) {
    return NextResponse.json(
      { message: "Please sign in to translate posts with Quovra AI." },
      { status: 401 }
    );
  }

  const limit = checkRateLimit(`ai-translate:${userId}`, 12, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { message: `Too many translation requests. Please wait ${limit.retryAfterSec}s.` },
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
    const title = String(reqBody?.title ?? "").trim().slice(0, 400);
    const body = String(reqBody?.body ?? "").trim().slice(0, 12000);
    const targetCode = isValidLanguageCode(reqBody?.targetLang)
      ? reqBody.targetLang.trim().toLowerCase()
      : "en";
    const postType = String(reqBody?.postType ?? "question");

    if (!title && !body) {
      return NextResponse.json(
        { message: "Content is required for translation." },
        { status: 400 }
      );
    }

    const target = getLanguageMeta(targetCode);
    const isCreative = postType === "poem";

    const ai = new GoogleGenAI({ apiKey });
    const result = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || DEFAULT_MODEL,
      contents: `TITLE:\n${title}\n\nBODY:\n${body}`,
      config: {
        systemInstruction: `Translate the following community post into ${target.name} (${target.code}). Preserve Markdown formatting, code blocks, links, and line breaks exactly${
          isCreative ? " (especially poem line breaks and poetic rhythm)" : ""
        }. Do not add commentary, greetings, or explanations. Return valid JSON with exactly two string keys: {"title":"...","body":"..."}.`,
        responseMimeType: "application/json",
      },
    });

    const raw = (result.text ?? "").trim();
    const parsed = JSON.parse(raw) as { title?: string; body?: string };
    return NextResponse.json({
      title: String(parsed.title ?? title),
      body: String(parsed.body ?? body),
      targetLang: target.code,
    });
  } catch (error) {
    return toApiErrorResponse(
      error,
      "Could not translate this post right now. Please try again.",
      "AI translate error"
    );
  }
}
