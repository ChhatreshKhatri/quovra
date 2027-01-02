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

  const limit = checkRateLimit(`ai-summarize:${userId}`, 6, 60_000);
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

    if (!questionId || !mongoose.Types.ObjectId.isValid(questionId)) {
      return NextResponse.json({ message: "Valid questionId is required." }, { status: 400 });
    }

    await connectDB();
    const question = await Question.findById(questionId).lean();
    if (!question) {
      return NextResponse.json({ message: "Question not found." }, { status: 404 });
    }

    const replies = question.answer ?? [];
    if (replies.length < 2) {
      return NextResponse.json(
        { message: "Add at least 2 replies before summarizing the discussion." },
        { status: 400 }
      );
    }

    const formattedReplies = replies
      .slice(0, 20)
      .map((r, i) => `Reply ${i + 1} by ${r.userAnswered}:\n${r.answerBody}`)
      .join("\n\n---\n\n");

    const prompt = [
      `Question Title: ${question.questionTitle}`,
      question.questionTags?.length
        ? `Topics: ${question.questionTags.map((t) => `#${t}`).join(" ")}`
        : "",
      `Question Details:\n${question.questionBody}`,
      `\nCommunity Replies (${replies.length} total):\n${formattedReplies}`,
    ]
      .filter(Boolean)
      .join("\n\n");

    const ai = new GoogleGenAI({ apiKey });
    const responseStream = await ai.models.generateContentStream({
      model: process.env.GEMINI_MODEL || DEFAULT_MODEL,
      contents: prompt,
      config: {
        systemInstruction:
          "You are Quovra AI summarizing a community discussion. Be concise, neutral, and strictly grounded in the provided replies. Never invent facts or claims not in the thread. Use these exact short Markdown headings:\n\n**Key takeaways**\n(2-4 concise bullet points)\n\n**Different perspectives**\n(summarize distinct viewpoints, or note if everyone agrees)\n\n**Important disagreements**\n(highlight real trade-offs or disagreements, or state 'No major disagreements noted.')\n\n**Most helpful replies**\n(reference reply numbers and author names with one short reason each)",
      },
    });

    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          for await (const chunk of responseStream) {
            if (request.signal.aborted) break;
            const text = chunk.text;
            if (text) controller.enqueue(encoder.encode(text));
          }
          controller.close();
        } catch (err) {
          console.error("AI summarize mid-stream error:", err);
          if (!request.signal.aborted) {
            controller.enqueue(
              encoder.encode("\n\n_[Summary interrupted. Please click Refresh summary to try again.]_")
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
      "Failed to summarize discussion. Please try again.",
      "AI summarize error"
    );
  }
}
