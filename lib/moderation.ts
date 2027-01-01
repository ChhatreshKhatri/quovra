import { GoogleGenAI } from "@google/genai";

const DEFAULT_MODEL = "gemini-3.5-flash-lite";

// Fast local baseline list (whole-word / obvious stems) so blatant abuse is blocked even if AI is unavailable
const BLOCKED_WORDS = [
  "fuck",
  "fucker",
  "fucking",
  "motherfucker",
  "shit",
  "bullshit",
  "bitch",
  "asshole",
  "bastard",
  "dick",
  "pussy",
  "cunt",
  "cock",
  "slut",
  "whore",
  "nigger",
  "nigga",
  "faggot",
  "retard",
  "porn",
  "rape",
  "rapist",
  "chutiya",
  "madarchod",
  "bhenchod",
  "bc",
  "mc",
  "gaandu",
  "gandu",
  "harami",
  "kamina",
  "randi",
];

// Two-letter abbreviations checked strictly as standalone words
const STRICT_WORD_RE = new RegExp(
  `\\b(${BLOCKED_WORDS.join("|")})\\b`,
  "i"
);

export interface ModerationResult {
  allowed: boolean;
  reason?: string;
}

function normalizeForCheck(text: string): string {
  return text
    .toLowerCase()
    .replace(/0/g, "o")
    .replace(/1/g, "i")
    .replace(/3/g, "e")
    .replace(/4/g, "a")
    .replace(/5/g, "s")
    .replace(/[@$]/g, (m) => (m === "@" ? "a" : "s"));
}

/**
 * Checks user-submitted fields for profanity, vulgarity, slurs, harassment, or explicit content.
 * Runs a fast local filter first, then verifies with Gemini (gemini-3.5-flash-lite).
 */
export async function moderateContent(
  fields: Record<string, string | undefined | null>
): Promise<ModerationResult> {
  const entries = Object.entries(fields)
    .map(([label, val]) => [label, String(val ?? "").trim()] as const)
    .filter(([, val]) => val.length > 0);

  if (entries.length === 0) {
    return { allowed: true };
  }

  // 1. Fast local baseline check
  for (const [label, val] of entries) {
    const normalized = normalizeForCheck(val);
    if (STRICT_WORD_RE.test(normalized)) {
      return {
        allowed: false,
        reason: `Your ${label} contains inappropriate or profane language. Please revise it.`,
      };
    }
  }

  // 2. Contextual AI check via Gemini
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return { allowed: true };
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const contentBlock = entries
      .map(([label, val]) => `${label}: ${val.slice(0, 1500)}`)
      .join("\n");

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || DEFAULT_MODEL,
      contents: `Check the following user-submitted fields for profanity, vulgarity, slurs, hate speech, sexual/explicit content, or harassment:\n\n${contentBlock}`,
      config: {
        systemInstruction:
          "You are a strict, fair content moderation classifier for a community Q&A platform. Note that normal technical words, programming discussions, and everyday English/Hindi/multilingual names are completely fine. Only flag actual profanity, vulgarity, slurs, explicit sexual content, hate speech, or personal harassment (including obfuscated spelling like f*ck, sh1t, etc.). Respond with EXACTLY 'ALLOW' if safe, or 'BLOCK: <field name>' (e.g. 'BLOCK: display name') if unsafe.",
      },
    });

    const verdict = (response.text ?? "").trim();
    if (verdict.toUpperCase().startsWith("BLOCK")) {
      const detail = verdict.slice(5).replace(/^[:\s-]+/, "").trim();
      return {
        allowed: false,
        reason: detail
          ? `Your ${detail} contains inappropriate or profane language. Please revise it.`
          : "Your submission contains inappropriate or profane language. Please revise it.",
      };
    }

    return { allowed: true };
  } catch (error) {
    console.error("Moderation AI check error (failing open):", error);
    return { allowed: true };
  }
}
