import { GoogleGenAI } from "@google/genai";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getAuthUserId } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rateLimit";
import { Question } from "@/lib/models/Question";
import { toApiErrorResponse } from "@/lib/apiError";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_MODEL = "gemini-3.5-flash-lite";

export async function POST(request: Request) {
  const userId = getAuthUserId(request);
  if (!userId) {
    return NextResponse.json(
      { message: "Please sign in to use Quovra AI." },
      { status: 401 }
    );
  }

  const limit = checkRateLimit(`ai-answer:${userId}`, 6, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { message: `Too many AI requests. Please wait ${limit.retryAfterSec}s.` },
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
    const body = await request.json();
    const questionId = typeof body?.questionId === "string" ? body.questionId.trim() : "";

    let title = String(body?.title ?? "").trim();
    let details = String(body?.body ?? "").trim();
    let tags: string[] = Array.isArray(body?.tags)
      ? body.tags.map((t: unknown) => String(t).trim()).filter(Boolean)
      : [];
    let existingReplies = "";

    if (questionId) {
      if (!mongoose.Types.ObjectId.isValid(questionId)) {
        return NextResponse.json({ message: "Invalid question ID." }, { status: 400 });
      }
      await connectDB();
      const question = await Question.findById(questionId).lean();
      if (!question) {
        return NextResponse.json({ message: "Question not found." }, { status: 404 });
      }
      title = question.questionTitle;
      details = question.questionBody;
      tags = question.questionTags ?? [];

      if (question.answer?.length) {
        existingReplies = question.answer
          .slice(0, 5)
          .map((a, i) => `Reply ${i + 1} (${a.userAnswered}): ${a.answerBody}`)
          .join("\n\n");
      }
    }

    if (!title && !details) {
      return NextResponse.json(
        { message: "Provide a questionId or title/body." },
        { status: 400 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });
    const prompt = [
      `Question Title: ${title}`,
      tags.length ? `Topics: ${tags.map((t) => `#${t}`).join(" ")}` : "",
      `Details:\n${details}`,
      existingReplies ? `\nExisting Replies (avoid repeating, add helpful clarity):\n${existingReplies}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    const responseStream = await ai.models.generateContentStream({
      model: process.env.GEMINI_MODEL || DEFAULT_MODEL,
      contents: prompt,
      config: {
        systemInstruction:
          "You are Quovra AI, a concise and practical senior software engineer helping members in a Q&A community. Give direct, accurate answers with short code examples when helpful. Keep formatting clean in plain text/Markdown without filler greetings.",
      },
    });

    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          for await (const chunk of responseStream) {
            if (request.signal.aborted) break;
            const text = chunk.text;
            if (text) {
              controller.enqueue(encoder.encode(text));
            }
          }
          controller.close();
        } catch (err) {
          console.error("AI answer mid-stream error:", err);
          if (!request.signal.aborted) {
            controller.enqueue(
              encoder.encode("\n\n_[Response interrupted. Please click Regenerate to try again.]_")
            );
          }
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    return toApiErrorResponse(
      error,
      "Failed to generate AI answer. Please try again.",
      "AI answer stream error"
    );
  }
}
