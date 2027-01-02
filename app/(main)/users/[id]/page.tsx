"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Eye, EyeOff, Pencil, X } from "lucide-react";
import { PostCard } from "@/components/PostCard";
import { SmartTextarea } from "@/components/SmartTextarea";
import { ProfileSkeleton } from "@/components/Skeletons";
import { useAuth } from "@/components/AuthProvider";
import { useToast } from "@/components/ToastProvider";
import { getSavedIds, subscribeSaved, syncSavedFromServer } from "@/lib/saved";
import { LABELS } from "@/lib/constants";
import { formatTimeAgo } from "@/lib/time";
import { getCached, setCached } from "@/lib/clientCache";
import type { QuestionItem, UserProfile } from "@/types";

export default function UserProfilePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { session, updateUser, login, logout } = useAuth();
  const { showToast } = useToast();

  const [profile, setProfile] = useState<UserProfile | null>(
    () => getCached<UserProfile>(`profile:${id}`) ?? null
  );
  const [questions, setQuestions] = useState<QuestionItem[]>(
    () => getCached<QuestionItem[]>("questions:list") ?? []
  );
  const [loading, setLoading] = useState(
    () => getCached<UserProfile>(`profile:${id}`) === undefined
  );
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
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [newEmailInput, setNewEmailInput] = useState("");
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [oldEmailOtp, setOldEmailOtp] = useState("");
  const [newEmailOtp, setNewEmailOtp] = useState("");
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [verifyOtp, setVerifyOtp] = useState("");
  const [verifySent, setVerifySent] = useState(false);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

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
        const qList = Array.isArray(questionsData) ? (questionsData as QuestionItem[]) : [];
        if (found) setCached(`profile:${id}`, found);
        setCached("questions:list", qList);
        setProfile(found);
        setQuestions(qList);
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
      showToast({ title: "Profile updated", message: "Your changes are saved.", variant: "success" });
    } catch {
      setSaveError("Network error while saving profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!session) return;
    setPasswordError(null);
    if (!currentPassword || !newPassword) {
      setPasswordError("Enter both your current and new password.");
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters long.");
      return;
    }
    setUpdatingPassword(true);
    try {
      const res = await fetch("/api/user/change-password", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setPasswordError(data?.message ?? "Could not update password.");
        return;
      }
      if (data?.token && data?.result) {
        login({ result: data.result, token: data.token });
      }
      setCurrentPassword("");
      setNewPassword("");
      showToast({
        title: "Password updated",
        message: "Other devices will be asked to sign in again.",
        variant: "success",
      });
    } catch {
      setPasswordError("Network error while updating password.");
    } finally {
      setUpdatingPassword(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!session) return;
    setDeleteError(null);
    if (!deletePassword) {
      setDeleteError("Enter your password to confirm deletion.");
      return;
    }
    setDeletingAccount(true);
    try {
      const res = await fetch("/api/user/delete", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({ password: deletePassword }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setDeleteError(data?.message ?? "Could not delete account.");
        return;
      }
      showToast({
        title: "Account deleted",
        message: "Your Quovra account has been permanently removed.",
        variant: "info",
      });
      logout();
      router.push("/");
    } catch {
      setDeleteError("Network error while deleting account.");
    } finally {
      setDeletingAccount(false);
    }
  };

  const handleSendVerifyOtp = async () => {
    if (!session?.result.email) return;
    setVerifyBusy(true);
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({ email: session.result.email }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        showToast({ message: data?.message ?? "Could not send code.", variant: "error" });
        return;
      }
      setVerifySent(true);
      showToast({
        title: "Code sent",
        message: `Check ${session.result.email} for your 6-digit verification code.`,
        variant: "info",
      });
    } catch {
      showToast({ message: "Network error while sending code.", variant: "error" });
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleConfirmVerifyOtp = async () => {
    if (!session?.result.email || !/^\d{6}$/.test(verifyOtp)) return;
    setVerifyBusy(true);
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: session.result.email, otp: verifyOtp }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        showToast({
          message: data?.message ?? "Invalid or expired code.",
          variant: "error",
        });
        return;
      }
      if (data?.token && data?.result) {
        login({ result: data.result, token: data.token });
      }
      setVerifySent(false);
      setVerifyOtp("");
      showToast({
        title: "Email verified",
        message: "Your email address is now verified.",
        variant: "success",
      });
    } catch {
      showToast({ message: "Network error while verifying code.", variant: "error" });
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleRequestEmailChange = async () => {
    if (!session) return;
    setEmailError(null);
    const cleaned = newEmailInput.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setEmailError("Please enter a valid email address.");
      return;
    }
    setEmailBusy(true);
    try {
      const res = await fetch("/api/user/change-email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({ newEmail: cleaned }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setEmailError(data?.message ?? "Could not send verification codes.");
        return;
      }
      setPendingEmail(data?.pendingEmail ?? cleaned);
      setOldEmailOtp("");
      setNewEmailOtp("");
      showToast({
        title: "Codes sent",
        message: "Check both your current and new email for 6-digit codes.",
        variant: "info",
      });
    } catch {
      setEmailError("Network error while sending codes.");
    } finally {
      setEmailBusy(false);
    }
  };

  const handleConfirmEmailChange = async () => {
    if (!session) return;
    setEmailError(null);
    if (!/^\d{6}$/.test(oldEmailOtp) || !/^\d{6}$/.test(newEmailOtp)) {
      setEmailError("Enter both 6-digit verification codes.");
      return;
    }
    setEmailBusy(true);
    try {
      const res = await fetch("/api/user/change-email", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({ oldOtp: oldEmailOtp, newOtp: newEmailOtp }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setEmailError(data?.message ?? "Could not verify email change.");
        return;
      }
      if (data?.token && data?.result) {
        login({ result: data.result, token: data.token });
      }
      setPendingEmail(null);
      setNewEmailInput("");
      setOldEmailOtp("");
      setNewEmailOtp("");
      showToast({
        title: "Email updated",
        message: "Other devices will be asked to sign in again.",
        variant: "success",
      });
    } catch {
      setEmailError("Network error while verifying codes.");
    } finally {
      setEmailBusy(false);
    }
  };

  return (
      <div className="min-w-0 flex-1 space-y-5">
        {loading ? (
          <ProfileSkeleton />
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

              {editSection === "all" ? (
                <form onSubmit={handleSave} className="space-y-5 border-t border-slate-100 pt-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900">Edit Profile</h2>
                    <button
                      type="button"
                      onClick={() => setEditSection(null)}
                      aria-label="Cancel editing"
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Close</span>
                    </button>
                  </div>

                  {editSection === "all" && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
                      {/* Profile Details Card */}
                      <div className="rounded-2xl border border-slate-200/80 bg-slate-50/40 p-5 space-y-4">
                        <div>
                          <h3 className="text-sm font-bold text-slate-900">Profile details</h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            How your name appears across Quovra.
                          </p>
                        </div>

                        <div>
                          <label htmlFor="profile-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Display name
                          </label>
                          <input
                            id="profile-name"
                            type="text"
                            required
                            maxLength={60}
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                          />
                        </div>

                        <div>
                          <label htmlFor="profile-username" className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Username <span className="font-normal text-slate-400">· permanent @handle</span>
                          </label>
                          <div className="flex items-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100/90">
                            <span className="pl-3.5 pr-0.5 text-sm text-slate-400">@</span>
                            <input
                              id="profile-username"
                              type="text"
                              disabled
                              value={username || handle}
                              className="w-full cursor-not-allowed bg-transparent py-2.5 pr-3.5 text-sm text-slate-500 outline-none"
                            />
                          </div>
                          <p className="mt-1.5 text-[11px] text-slate-400">
                            Unique handle for sign-in and your profile URL — cannot be edited.
                          </p>
                        </div>

                        {saveError && (
                          <p
                            role="alert"
                            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700"
                          >
                            {saveError}
                          </p>
                        )}

                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="submit"
                            disabled={saving}
                            className="rounded-full bg-qovra px-5 py-2 text-sm font-semibold text-white shadow-sm hover:brightness-110 disabled:opacity-50 transition cursor-pointer"
                          >
                            {saving ? "Saving..." : "Save changes"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditSection(null)}
                            className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>

                      {/* Account Security Column */}
                      <div className="space-y-4">
                        {/* Email & Verification Card */}
                        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/40 p-5 space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="text-sm font-bold text-slate-900">Email &amp; verification</h3>
                              <p className="mt-0.5 text-xs text-slate-500 truncate">
                                <span className="font-medium text-slate-700">{session?.result.email}</span>
                              </p>
                            </div>
                            {session?.result.emailVerified ? (
                              <span className="shrink-0 inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                                Verified
                              </span>
                            ) : (
                              <span className="shrink-0 inline-flex rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-200">
                                Unverified
                              </span>
                            )}
                          </div>

                          {session && !session.result.emailVerified && (
                            <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 p-3 space-y-2.5">
                              {!verifySent ? (
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <p className="text-xs text-amber-900">
                                    Verify your email address with a 6-digit OTP.
                                  </p>
                                  <button
                                    type="button"
                                    disabled={verifyBusy}
                                    onClick={handleSendVerifyOtp}
                                    className="rounded-full bg-amber-600 px-3.5 py-1 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50 transition cursor-pointer"
                                  >
                                    {verifyBusy ? "Sending..." : "Verify email"}
                                  </button>
                                </div>
                              ) : (
                                <div className="space-y-1.5">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <input
                                      type="text"
                                      inputMode="numeric"
                                      maxLength={6}
                                      placeholder="6-digit OTP"
                                      value={verifyOtp}
                                      onChange={(e) =>
                                        setVerifyOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                                      }
                                      className="min-w-[120px] flex-1 rounded-xl border border-amber-200 bg-white px-3 py-1.5 text-sm tracking-widest outline-none focus:border-amber-500"
                                    />
                                    <button
                                      type="button"
                                      disabled={verifyBusy || verifyOtp.length !== 6}
                                      onClick={handleConfirmVerifyOtp}
                                      className="rounded-full bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50 transition cursor-pointer"
                                    >
                                      {verifyBusy ? "Verifying..." : "Confirm"}
                                    </button>
                                    <button
                                      type="button"
                                      disabled={verifyBusy}
                                      onClick={handleSendVerifyOtp}
                                      className="text-xs font-medium text-amber-800 hover:underline cursor-pointer"
                                    >
                                      Resend
                                    </button>
                                  </div>
                                  <p className="text-[11px] text-amber-800/80">
                                    Code expires in 15 minutes.
                                  </p>
                                </div>
                              )}
                            </div>
                          )}

                          {!pendingEmail ? (
                            <div className="space-y-1.5">
                              <div className="flex items-center gap-2">
                                <input
                                  type="email"
                                  placeholder="New email address"
                                  value={newEmailInput}
                                  onChange={(e) => setNewEmailInput(e.target.value)}
                                  className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                                />
                                <button
                                  type="button"
                                  disabled={emailBusy || !newEmailInput.trim()}
                                  onClick={handleRequestEmailChange}
                                  className="shrink-0 rounded-full border border-indigo-200 bg-white px-4 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-600 hover:border-indigo-600 hover:text-white disabled:opacity-45 disabled:hover:bg-white disabled:hover:text-indigo-700 disabled:hover:border-indigo-200 transition cursor-pointer"
                                >
                                  {emailBusy ? "Sending..." : "Send OTPs"}
                                </button>
                              </div>
                              <p className="text-[11px] text-slate-400">
                                Can be changed once every 30 days. Requires OTP from both emails.
                              </p>
                            </div>
                          ) : (
                            <div className="space-y-2.5">
                              <p className="text-xs text-indigo-700">
                                Enter the codes sent to <span className="font-semibold">{session?.result.email}</span> and <span className="font-semibold">{pendingEmail}</span> (expire in 15 minutes):
                              </p>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  maxLength={6}
                                  placeholder="Current email OTP"
                                  value={oldEmailOtp}
                                  onChange={(e) =>
                                    setOldEmailOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                                  }
                                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm tracking-widest outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                                />
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  maxLength={6}
                                  placeholder="New email OTP"
                                  value={newEmailOtp}
                                  onChange={(e) =>
                                    setNewEmailOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                                  }
                                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm tracking-widest outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                                />
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={emailBusy || oldEmailOtp.length !== 6 || newEmailOtp.length !== 6}
                                  onClick={handleConfirmEmailChange}
                                  className="rounded-full bg-qovra px-4 py-1.5 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-50 transition cursor-pointer"
                                >
                                  {emailBusy ? "Verifying..." : "Verify & update email"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPendingEmail(null);
                                    setEmailError(null);
                                  }}
                                  className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          )}

                          {emailError && (
                            <p className="text-xs font-medium text-red-600">{emailError}</p>
                          )}
                        </div>

                        {/* Change Password Card */}
                        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/40 p-5 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-sm font-bold text-slate-900">Change password</h3>
                            <button
                              type="button"
                              onClick={() => setShowPasswords((v) => !v)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-indigo-700 cursor-pointer"
                            >
                              {showPasswords ? (
                                <>
                                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Hide</span>
                                </>
                              ) : (
                                <>
                                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Show</span>
                                </>
                              )}
                            </button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <input
                              type={showPasswords ? "text" : "password"}
                              autoComplete="current-password"
                              placeholder="Current password"
                              value={currentPassword}
                              onChange={(e) => setCurrentPassword(e.target.value)}
                              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                            />
                            <input
                              type={showPasswords ? "text" : "password"}
                              autoComplete="new-password"
                              placeholder="New password (8+ chars)"
                              value={newPassword}
                              onChange={(e) => setNewPassword(e.target.value)}
                              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                            />
                          </div>
                          {passwordError && (
                            <p className="text-xs font-medium text-red-600">{passwordError}</p>
                          )}
                          <button
                            type="button"
                            disabled={updatingPassword || !currentPassword || !newPassword}
                            onClick={handleChangePassword}
                            className="rounded-full border border-indigo-200 bg-white px-4 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-600 hover:border-indigo-600 hover:text-white disabled:opacity-45 disabled:hover:bg-white disabled:hover:text-indigo-700 disabled:hover:border-indigo-200 transition cursor-pointer"
                          >
                            {updatingPassword ? "Updating..." : "Update password"}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {editSection === "all" && (
                    <div className="rounded-2xl border border-red-100 bg-red-50/30 px-5 py-3.5">
                      {!showDeleteConfirm ? (
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                          <p className="text-xs text-slate-600">
                            Permanently delete your account and all associated data. This action cannot be undone.
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setShowDeleteConfirm(true);
                              setDeleteError(null);
                              setDeletePassword("");
                            }}
                            className="shrink-0 self-start sm:self-auto rounded-full border border-red-200 bg-white px-4 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-600 hover:border-red-600 hover:text-white transition cursor-pointer"
                          >
                            Delete account
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                          <input
                            type="password"
                            autoComplete="current-password"
                            placeholder="Confirm your password to delete"
                            value={deletePassword}
                            onChange={(e) => setDeletePassword(e.target.value)}
                            className="min-w-0 flex-1 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-red-500"
                          />
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={deletingAccount || !deletePassword}
                              onClick={handleDeleteAccount}
                              className="rounded-full bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50 transition cursor-pointer"
                            >
                              {deletingAccount ? "Deleting..." : "Permanently delete"}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setShowDeleteConfirm(false);
                                setDeletePassword("");
                                setDeleteError(null);
                              }}
                              className="px-2 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                      {deleteError && showDeleteConfirm && (
                        <p className="mt-2 text-xs font-medium text-red-700">{deleteError}</p>
                      )}
                    </div>
                  )}

                </form>
              ) : (
                <div className="grid grid-cols-1 gap-5 border-t border-slate-100 pt-5">
                  {/* About Section (inline editable without hiding Topics) */}
                  <div>
                    <div className="mb-1.5 flex max-w-2xl items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <h2 className="text-sm font-bold text-slate-900">About</h2>
                        {isOwner && profile.about && editSection !== "about" && (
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
                      {editSection === "about" && (
                        <span
                          className={`text-[11px] tabular-nums ${
                            about.length > 300 ? "text-red-600 font-medium" : "text-slate-400"
                          }`}
                        >
                          {about.length}/300
                        </span>
                      )}
                    </div>

                    {editSection === "about" ? (
                      <form onSubmit={handleSave} className="max-w-2xl space-y-2.5">
                        <SmartTextarea
                          rows={3}
                          value={about}
                          onChange={(val) => setAbout(val.slice(0, 300))}
                          placeholder="Tell the community about yourself..."
                          assistAction="improve_clarity"
                          contextTitle="User profile bio"
                          contextTopics={selectedTags}
                        />
                        {saveError && (
                          <p
                            role="alert"
                            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700"
                          >
                            {saveError}
                          </p>
                        )}
                        <div className="flex items-center gap-2">
                          <button
                            type="submit"
                            disabled={saving}
                            className="rounded-full bg-qovra px-4 py-1.5 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-50 transition cursor-pointer"
                          >
                            {saving ? "Saving..." : "Save about"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditSection(null)}
                            className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs text-slate-600 hover:bg-slate-50 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : profile.about ? (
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

                  {/* Topics Section (inline editable without hiding About) */}
                  <div>
                    <div className="mb-2 flex max-w-2xl items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <h2 className="text-sm font-bold text-slate-900">
                          Topics
                          {editSection === "topics" && (
                            <span className="ml-1.5 text-xs font-normal text-slate-400">· up to 8</span>
                          )}
                        </h2>
                        {isOwner && Boolean(profile.tags?.length) && editSection !== "topics" && (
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
                      {editSection === "topics" && (
                        <span className="text-xs text-slate-400 tabular-nums">{selectedTags.length}/8</span>
                      )}
                    </div>

                    {editSection === "topics" ? (
                      <form onSubmit={handleSave} className="max-w-2xl space-y-2.5">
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

                        {saveError && (
                          <p
                            role="alert"
                            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700"
                          >
                            {saveError}
                          </p>
                        )}

                        <div className="flex items-center gap-2">
                          <button
                            type="submit"
                            disabled={saving}
                            className="rounded-full bg-qovra px-4 py-1.5 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-50 transition cursor-pointer"
                          >
                            {saving ? "Saving..." : "Save topics"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditSection(null)}
                            className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs text-slate-600 hover:bg-slate-50 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : profile.tags?.length ? (
                      <div className="flex flex-wrap gap-1.5">
                        {profile.tags.map((tag) => (
                          <Link
                            key={tag}
                            href={`/topics/${encodeURIComponent(tag)}`}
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
