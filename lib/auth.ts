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

function getCookieToken(request: Request, name: string): string | null {
  const cookieHeader = request.headers.get("cookie");
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const [rawKey, ...rest] = part.trim().split("=");
    if (rawKey === name) {
      return decodeURIComponent(rest.join("=").trim()) || null;
    }
  }
  return null;
}

export function getAuthTokenPayload(request: Request): { id: string; iat?: number } | null {
  try {
    const authHeader = request.headers.get("authorization");
    let token: string | null = null;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.slice(7).trim() || null;
    }
    if (!token) {
      token = getCookieToken(request, "quovra_token");
    }
    if (!token) return null;
    const decoded = jwt.verify(token, getJwtSecret()) as TokenPayload & { iat?: number };
    return decoded?.id ? { id: decoded.id, iat: decoded.iat } : null;
  } catch {
    return null;
  }
}

export function getAuthUserId(request: Request): string | null {
  return getAuthTokenPayload(request)?.id ?? null;
}

export function toPublicUser(
  doc: {
    _id: { toString(): string };
    name: string;
    username?: string;
    email?: string;
    about?: string;
    tags?: string[];
    emailVerified?: boolean;
    joinedOn?: Date | string;
  },
  includeEmail = false
): UserProfile {
  const user: UserProfile = {
    _id: doc._id.toString(),
    name: doc.name,
    ...(doc.username ? { username: doc.username } : {}),
    about: doc.about ?? "",
    tags: Array.isArray(doc.tags) ? doc.tags : [],
    joinedOn: doc.joinedOn ? new Date(doc.joinedOn).toISOString() : new Date().toISOString(),
  };
  if (includeEmail && doc.email) {
    user.email = doc.email;
    user.emailVerified = Boolean(doc.emailVerified);
  }
  return user;
}
