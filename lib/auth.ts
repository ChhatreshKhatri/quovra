import jwt from "jsonwebtoken";
import type { UserProfile } from "@/types";

interface TokenPayload {
  id: string;
  email: string;
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not configured.");
  }
  return secret;
}

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: "7d" });
}

export function getAuthUserId(request: Request): string | null {
  try {
    const authHeader = request.headers.get("authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
    const token = authHeader.slice(7).trim();
    if (!token) return null;
    const decoded = jwt.verify(token, getJwtSecret()) as TokenPayload;
    return decoded?.id ?? null;
  } catch {
    return null;
  }
}

export function toPublicUser(
  doc: {
    _id: { toString(): string };
    name: string;
    email?: string;
    about?: string;
    tags?: string[];
    joinedOn?: Date | string;
  },
  includeEmail = false
): UserProfile {
  const user: UserProfile = {
    _id: doc._id.toString(),
    name: doc.name,
    about: doc.about ?? "",
    tags: Array.isArray(doc.tags) ? doc.tags : [],
    joinedOn: doc.joinedOn ? new Date(doc.joinedOn).toISOString() : new Date().toISOString(),
  };
  if (includeEmail && doc.email) {
    user.email = doc.email;
  }
  return user;
}
