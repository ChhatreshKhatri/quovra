const STORAGE_PREFIX = "quovra-saved:";
const CHANGE_EVENT = "quovra-saved-changed";

function getStorageKey(userId?: string | null): string | null {
  if (!userId) return null;
  return `${STORAGE_PREFIX}${userId}`;
}

function writeCache(userId: string, ids: string[]): void {
  const key = getStorageKey(userId);
  if (!key || typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(ids));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // ignore storage quota errors
  }
}

export function getSavedIds(userId?: string | null): string[] {
  if (typeof window === "undefined") return [];
  const key = getStorageKey(userId);
  if (!key) return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function isSaved(id: string, userId?: string | null): boolean {
  return getSavedIds(userId).includes(id);
}

/**
 * Syncs the user's saved post IDs from MongoDB into the local cache.
 */
export async function syncSavedFromServer(
  token: string,
  userId: string
): Promise<string[] | null> {
  try {
    const res = await fetch("/api/user/saved", {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (Array.isArray(data?.savedIds)) {
      writeCache(userId, data.savedIds);
      return data.savedIds;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Optimistically toggles a saved post locally, then persists atomically to MongoDB.
 */
export function toggleSaved(
  id: string,
  userId?: string | null,
  token?: string | null
): boolean {
  if (!userId) return false;
  const previous = getSavedIds(userId);
  const set = new Set(previous);
  const saved = !set.has(id);
  if (saved) set.add(id);
  else set.delete(id);

  writeCache(userId, Array.from(set));

  if (token) {
    fetch("/api/user/saved", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ postId: id }),
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("toggle failed"))))
      .then((data) => {
        if (Array.isArray(data?.savedIds)) {
          writeCache(userId, data.savedIds);
        }
      })
      .catch(() => {
        // Roll back optimistic state on failure
        writeCache(userId, previous);
      });
  }

  return saved;
}

/**
 * Optimistically clears all saved posts locally, then clears them in MongoDB.
 */
export function clearSaved(userId?: string | null, token?: string | null): void {
  if (!userId) return;
  const previous = getSavedIds(userId);
  writeCache(userId, []);

  if (token) {
    fetch("/api/user/saved", {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        if (!res.ok) throw new Error("clear failed");
      })
      .catch(() => {
        writeCache(userId, previous);
      });
  }
}

export function subscribeSaved(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener(CHANGE_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(CHANGE_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}
