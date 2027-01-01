const STORAGE_PREFIX = "quovra-saved:";
const CHANGE_EVENT = "quovra-saved-changed";

function getStorageKey(userId?: string | null): string | null {
  if (!userId) return null;
  return `${STORAGE_PREFIX}${userId}`;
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

export function toggleSaved(id: string, userId?: string | null): boolean {
  const key = getStorageKey(userId);
  if (!key) return false;
  const set = new Set(getSavedIds(userId));
  let saved = false;
  if (set.has(id)) {
    set.delete(id);
    saved = false;
  } else {
    set.add(id);
    saved = true;
  }
  try {
    window.localStorage.setItem(key, JSON.stringify(Array.from(set)));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // ignore storage quota errors
  }
  return saved;
}

export function clearSaved(userId?: string | null): void {
  const key = getStorageKey(userId);
  if (!key) return;
  try {
    window.localStorage.removeItem(key);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // ignore storage errors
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
