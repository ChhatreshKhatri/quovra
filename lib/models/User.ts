import mongoose, { Schema, type Model } from "mongoose";

export interface IUser {
  name: string;
  username?: string;
  email: string;
  password: string;
  about?: string;
  tags: string[];
  savedPosts: string[];
  emailVerified: boolean;
  emailVerifyTokenHash?: string | null;
  emailVerifyExpires?: Date | null;
  resetPasswordTokenHash?: string | null;
  resetPasswordExpires?: Date | null;
  passwordChangedAt?: Date | null;
  emailChangedAt?: Date | null;
  pendingEmail?: string | null;
  pendingEmailOldOtpHash?: string | null;
  pendingEmailNewOtpHash?: string | null;
  pendingEmailExpires?: Date | null;
  joinedOn: Date;
}

const userSchema = new Schema<IUser>({
  name: { type: String, required: true, trim: true },
  username: { type: String, trim: true, lowercase: true, unique: true, sparse: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  password: { type: String, required: true },
  about: { type: String, default: "" },
  tags: { type: [String], default: [] },
  savedPosts: { type: [String], default: [] },
  emailVerified: { type: Boolean, default: false },
  emailVerifyTokenHash: { type: String, default: null },
  emailVerifyExpires: { type: Date, default: null },
  resetPasswordTokenHash: { type: String, default: null },
  resetPasswordExpires: { type: Date, default: null },
  passwordChangedAt: { type: Date, default: null },
  emailChangedAt: { type: Date, default: null },
  pendingEmail: { type: String, default: null },
  pendingEmailOldOtpHash: { type: String, default: null },
  pendingEmailNewOtpHash: { type: String, default: null },
  pendingEmailExpires: { type: Date, default: null },
  joinedOn: { type: Date, default: Date.now },
});

// Preserves the existing "users" MongoDB collection name
export const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", userSchema);
