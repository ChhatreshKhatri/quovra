"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Pencil, X } from "lucide-react";
import { PostCard } from "@/components/PostCard";
import { SmartTextarea } from "@/components/SmartTextarea";
import { useAuth } from "@/components/AuthProvider";
import { getSavedIds, subscribeSaved, syncSavedFromServer } from "@/lib/saved";
import { LABELS } from "@/lib/constants";
import { formatTimeAgo } from "@/lib/time";
import type { QuestionItem, UserProfile } from "@/types";

export default function UserProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { session, updateUser } = useAuth();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"questions" | "answers" | "saved">("questions");
  const [savedIds, setSavedIds] = useState<string[]>([]);

  useEffect(() => {
    const uid = session?.result._id ?? null;
    const token = session?.token ?? null;
    const sync = () => setSavedIds(getSavedIds(uid));
    const timer = setTimeout(sync, 0);
    const unsub = subscribeSaved(sync);
    if (uid && token) {
      void syncSavedFromServer(token, uid);
    }
    return () => {
      clearTimeout(timer);
      unsub();
    };
  }, [session]);

  const savedQuestions = useMemo(() => {
    const idSet = new Set(savedIds);
    return questions.filter((q) => idSet.has(q._id));
  }, [questions, savedIds]);

  const [editSection, setEditSection] = useState<null | "all" | "about" | "topics">(null);
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [about, setAbout] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [tagQuery, setTagQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const SUGGESTED_TOPICS = [
    "web-development",
    "ai-tools",
    "productivity",
    "programming",
    "nextjs",
    "apps",
  ];

  const isOwner = session?.result._id === id;

  const openEdit = (section: "all" | "about" | "topics") => {
    if (profile) {
      setName(profile.name);
      setUsername(profile.username ?? "");
      setAbout(profile.about ?? "");
      setSelectedTags(profile.tags ?? []);
      setTagQuery("");
    }
    setSaveError(null);
    setEditSection(section);
  };

  const addTags = (rawItems: string[]) => {
    setSelectedTags((prev) => {
      const next = [...prev];
      for (const raw of rawItems) {
        const clean = raw
          .trim()
          .toLowerCase()
          .replace(/^#+/, "")
          .replace(/\s+/g, "-");
        if (clean && !next.includes(clean) && next.length < 8) {
          next.push(clean);
        }
      }
      return next;
    });
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/api/user/getAllUsers", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/questions/get", { cache: "no-store" }).then((r) => r.json()),
    ])
      .then(([usersData, questionsData]) => {
        if (cancelled) return;
        const found = Array.isArray(usersData)
          ? (usersData as UserProfile[]).find((u) => u._id === id) ?? null
          : null;
        setProfile(found);
        setQuestions(Array.isArray(questionsData) ? (questionsData as QuestionItem[]) : []);
        if (found) {
          setName(found.name);
          setAbout(found.about ?? "");
          setSelectedTags(found.tags ?? []);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const userQuestions = useMemo(
    () =>
      questions
        .filter((q) => q.userId === id)
        .sort((a, b) => new Date(b.askedOn).getTime() - new Date(a.askedOn).getTime()),
    [questions, id]
  );

  const userAnswers = useMemo(() => {
    const items: {
      answerId: string;
      questionId: string;
      questionTitle: string;
      answerBody: string;
      answeredOn: string;
    }[] = [];
    for (const q of questions) {
      for (const a of q.answer ?? []) {
        if (a.userId === id) {
          items.push({
            answerId: a._id,
            questionId: q._id,
            questionTitle: q.questionTitle,
            answerBody: a.answerBody,
            answeredOn: a.answeredOn,
          });
        }
      }
    }
    return items.sort(
      (a, b) => new Date(b.answeredOn).getTime() - new Date(a.answeredOn).getTime()
    );
  }, [questions, id]);

  const handle = profile
    ? profile.username ||
      profile.name.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 24) ||
      "member"
    : "";

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    setSaving(true);
    setSaveError(null);
    try {
      const finalTags = [...selectedTags];
      const leftover = tagQuery.trim().toLowerCase().replace(/^#+/, "");
      if (leftover && !finalTags.includes(leftover) && finalTags.length < 8) {
        finalTags.push(leftover);
      }
      const res = await fetch(`/api/user/update/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({
          name: name.trim() || profile?.name || "",
          ...(editSection === "all" && username.trim()
            ? { username: username.trim().toLowerCase().replace(/^@+/, "") }
            : {}),
          about: about.trim(),
          tags: finalTags.slice(0, 8),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setSaveError(data?.message ?? "Could not save profile. Please try again.");
        return;
      }
      const updated = data as UserProfile;
      setProfile(updated);
      updateUser(updated);
      setTagQuery("");
      setEditSection(null);
    } catch {
      setSaveError("Network error while saving profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
      <div className="min-w-0 flex-1 space-y-5">
        {loading ? (
          <div className="space-y-4">
            <div className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            <div className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          </div>
        ) : !profile ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
            Member not found.
          </div>
        ) : (
          <>
            {/* Profile Header Card */}
            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 sm:h-20 sm:w-20 shrink-0 items-center justify-center rounded-full bg-qovra text-2xl sm:text-3xl font-bold text-white shadow-sm">
                    {profile.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="space-y-0.5">
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                      {profile.name}
                    </h1>
                    <p className="text-sm text-slate-500">@{handle}</p>
                    <p className="text-xs text-slate-500">
                      Joined{" "}
                      {new Date(profile.joinedOn).toLocaleDateString("en-US", {
                        month: "long",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                </div>

                {isOwner && !editSection && (
                  <button
                    type="button"
                    onClick={() => openEdit("all")}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-sm font-medium text-slate-700 hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700 transition cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit profile</span>
                  </button>
                )}
              </div>

              {editSection ? (
                <form onSubmit={handleSave} className="max-w-2xl space-y-4 border-t border-slate-100 pt-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-900">
                      {editSection === "about"
                        ? "Edit About"
                        : editSection === "topics"
                          ? "Edit Topics"
                          : "Edit Profile"}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setEditSection(null)}
                      aria-label="Cancel editing"
                      className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  {editSection === "all" && (
                    <div className="space-y-3">
                      <div>
                        <label htmlFor="profile-name" className="block text-sm font-medium text-slate-700 mb-1">
                          Display name
                        </label>
                        <input
                          id="profile-name"
                          type="text"
                          required
                          maxLength={60}
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full max-w-md rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                        />
                      </div>
                      <div>
                        <label htmlFor="profile-username" className="block text-sm font-medium text-slate-700 mb-1">
                          Username <span className="font-normal text-slate-400">· unique @handle</span>
                        </label>
                        <div className="flex max-w-md items-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-100">
                          <span className="pl-3.5 text-sm text-slate-400">@</span>
                          <input
                            id="profile-username"
                            type="text"
                            maxLength={24}
                            placeholder="e.g. alex_dev"
                            value={username}
                            onChange={(e) =>
                              setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))
                            }
                            className="w-full bg-transparent px-1.5 py-2 text-sm outline-none placeholder:text-slate-400"
                          />
                        </div>
                        <p className="mt-1 text-[11px] text-slate-400">
                          3–24 characters: lowercase letters, numbers, or underscores.
                        </p>
                      </div>
                    </div>
                  )}

                  {(editSection === "all" || editSection === "about") && (
                    <div>
                      <div className="mb-1 flex items-center justify-between">
                        <label className="block text-sm font-medium text-slate-700">About</label>
                        <span
                          className={`text-[11px] tabular-nums ${
                            about.length > 300 ? "text-red-600 font-medium" : "text-slate-400"
                          }`}
                        >
                          {about.length}/300
                        </span>
                      </div>
                      <SmartTextarea
                        rows={3}
                        value={about}
                        onChange={(val) => setAbout(val.slice(0, 300))}
                        placeholder="Tell the community about yourself..."
                        assistAction="improve_clarity"
                        contextTitle="User profile bio"
                        contextTopics={selectedTags}
                      />
                    </div>
                  )}

                  {(editSection === "all" || editSection === "topics") && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label htmlFor="profile-topics" className="text-sm font-medium text-slate-700">
                          Topics <span className="font-normal text-slate-400">· up to 8</span>
                        </label>
                        <span className="text-xs text-slate-400">{selectedTags.length}/8</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-100 transition">
                        {selectedTags.map((tag) => (
                          <span
                            key={tag}
                            className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700"
                          >
                            #{tag}
                            <button
                              type="button"
                              aria-label={`Remove ${tag}`}
                              onClick={() =>
                                setSelectedTags((prev) => prev.filter((t) => t !== tag))
                              }
                              className="text-indigo-400 hover:text-indigo-900 cursor-pointer"
                            >
                              <X className="h-3 w-3" aria-hidden="true" />
                            </button>
                          </span>
                        ))}

                        {selectedTags.length < 8 && (
                          <input
                            id="profile-topics"
                            type="text"
                            value={tagQuery}
                            onChange={(e) => {
                              const raw = e.target.value;
                              if (/[\s,]/.test(raw)) {
                                const endsWithDelim = /[\s,]$/.test(raw);
                                const parts = raw.split(/[\s,]+/).filter(Boolean);
                                const toAdd = endsWithDelim ? parts : parts.slice(0, -1);
                                const remainder = endsWithDelim ? "" : (parts[parts.length - 1] ?? "");
                                if (toAdd.length > 0) addTags(toAdd);
                                setTagQuery(remainder);
                              } else {
                                setTagQuery(raw);
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === "," || e.key === " ") {
                                if (tagQuery.trim()) {
                                  e.preventDefault();
                                  addTags([tagQuery]);
                                  setTagQuery("");
                                } else if (e.key === " " || e.key === ",") {
                                  e.preventDefault();
                                }
                              } else if (
                                e.key === "Backspace" &&
                                !tagQuery &&
                                selectedTags.length > 0
                              ) {
                                setSelectedTags((prev) => prev.slice(0, -1));
                              }
                            }}
                            placeholder="+ Add topic (space or comma)"
                            className="min-w-[160px] flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
                          />
                        )}
                      </div>

                      {selectedTags.length < 8 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] text-slate-400">Suggestions:</span>
                          {SUGGESTED_TOPICS.filter((t) => !selectedTags.includes(t)).map((topic) => (
                            <button
                              key={topic}
                              type="button"
                              onClick={() => addTags([topic])}
                              className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 transition cursor-pointer"
                            >
                              + #{topic}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {saveError && (
                    <p
                      role="alert"
                      className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700"
                    >
                      {saveError}
                    </p>
                  )}

                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={saving}
                      className="rounded-full bg-qovra px-5 py-2 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50 transition cursor-pointer"
                    >
                      {saving ? "Saving..." : "Save changes"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditSection(null)}
                      className="rounded-full border border-slate-200 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-5">
                  <div>
                    <div className="mb-1 flex items-center gap-2">
                      <h2 className="text-sm font-bold text-slate-900">About</h2>
                      {isOwner && profile.about && (
                        <button
                          type="button"
                          onClick={() => openEdit("about")}
                          aria-label="Edit about"
                          className="text-slate-400 hover:text-indigo-600 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                    {profile.about ? (
                      <p className="text-sm leading-relaxed text-slate-600 whitespace-pre-wrap">
                        {profile.about}
                      </p>
                    ) : (
                      <p className="text-sm text-slate-400">
                        {isOwner ? (
                          <button
                            type="button"
                            onClick={() => openEdit("about")}
                            className="text-indigo-600 hover:underline cursor-pointer"
                          >
                            Tell the community about yourself
                          </button>
                        ) : (
                          "This member hasn't added a bio yet."
                        )}
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="mb-2 flex items-center gap-2">
                      <h2 className="text-sm font-bold text-slate-900">Topics</h2>
                      {isOwner && Boolean(profile.tags?.length) && (
                        <button
                          type="button"
                          onClick={() => openEdit("topics")}
                          aria-label="Edit topics"
                          className="text-slate-400 hover:text-indigo-600 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                    {profile.tags?.length ? (
                      <div className="flex flex-wrap gap-1.5">
                        {profile.tags.map((tag) => (
                          <Link
                            key={tag}
                            href={`/questions?tag=${encodeURIComponent(tag)}`}
                            className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 hover:bg-qovra hover:text-white transition"
                          >
                            #{tag}
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-400">
                        {isOwner ? (
                          <button
                            type="button"
                            onClick={() => openEdit("topics")}
                            className="text-indigo-600 hover:underline cursor-pointer"
                          >
                            Add topics you care about
                          </button>
                        ) : (
                          "No topics selected yet."
                        )}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </section>

            {/* Activity Section */}
            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-slate-900">Activity</h2>
                <div className="flex rounded-full border border-slate-200 bg-slate-50 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setActiveTab("questions")}
                    className={`rounded-full px-3.5 py-1 font-semibold transition cursor-pointer ${
                      activeTab === "questions"
                        ? "bg-qovra text-white shadow-xs"
                        : "text-slate-600 hover:text-indigo-700"
                    }`}
                  >
                    Posts ({userQuestions.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("answers")}
                    className={`rounded-full px-3.5 py-1 font-semibold transition cursor-pointer ${
                      activeTab === "answers"
                        ? "bg-qovra text-white shadow-xs"
                        : "text-slate-600 hover:text-indigo-700"
                    }`}
                  >
                    Replies ({userAnswers.length})
                  </button>
                  {isOwner && (
                    <button
                      type="button"
                      onClick={() => setActiveTab("saved")}
                      className={`rounded-full px-3.5 py-1 font-semibold transition cursor-pointer ${
                        activeTab === "saved"
                          ? "bg-qovra text-white shadow-xs"
                          : "text-slate-600 hover:text-indigo-700"
                      }`}
                    >
                      {LABELS.saved} ({savedQuestions.length})
                    </button>
                  )}
                </div>
              </div>

              {activeTab === "saved" && isOwner ? (
                savedQuestions.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-sm text-slate-500">
                    {LABELS.savedEmptyHint}
                  </p>
                ) : (
                  <div className="space-y-3">
                    {savedQuestions.map((q) => (
                      <PostCard key={q._id} post={q} />
                    ))}
                  </div>
                )
              ) : activeTab === "questions" ? (
                userQuestions.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-sm text-slate-500">
                    No posts published yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {userQuestions.map((q) => (
                      <PostCard key={q._id} post={q} />
                    ))}
                  </div>
                )
              ) : userAnswers.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-sm text-slate-500">
                  No replies posted yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {userAnswers.map((ans) => (
                    <Link
                      key={ans.answerId}
                      href={`/questions/${ans.questionId}`}
                      className="block rounded-xl border border-slate-200/80 p-4 hover:border-indigo-300 hover:shadow-xs transition space-y-1.5"
                    >
                      <p className="text-sm font-semibold text-indigo-700">{ans.questionTitle}</p>
                      <p className="line-clamp-2 text-sm text-slate-600">{ans.answerBody}</p>
                      <p className="text-xs text-slate-400">
                        Answered {formatTimeAgo(ans.answeredOn)}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
  );
}
