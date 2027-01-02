import mongoose, { Schema, type Model } from "mongoose";

export interface IUser {
  name: string;
  email: string;
  password: string;
  about?: string;
  tags: string[];
  savedPosts: string[];
  joinedOn: Date;
}

const userSchema = new Schema<IUser>({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  password: { type: String, required: true },
  about: { type: String, default: "" },
  tags: { type: [String], default: [] },
  savedPosts: { type: [String], default: [] },
  joinedOn: { type: Date, default: Date.now },
});

// Preserves the existing "users" MongoDB collection name
export const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", userSchema);
