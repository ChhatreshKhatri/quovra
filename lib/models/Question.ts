import mongoose, { Schema, type Model } from "mongoose";

export interface IAnswer {
  _id?: mongoose.Types.ObjectId;
  answerBody: string;
  userAnswered: string;
  userId?: string;
  answeredOn: Date;
}

export interface IQuestion {
  questionTitle: string;
  questionBody: string;
  questionTags: string[];
  noOfAnswers: number;
  upVote: string[];
  downVote: string[];
  userPosted: string;
  userId?: string;
  askedOn: Date;
  pinned: boolean;
  isOfficial: boolean;
  postType: "question" | "discussion" | "blog" | "guide" | "review" | "poem";
  language: string;
  rating?: number;
  coverImage?: string;
  answer: IAnswer[];
}

const answerSchema = new Schema<IAnswer>({
  answerBody: { type: String, required: true },
  userAnswered: { type: String, required: true },
  userId: { type: String },
  answeredOn: { type: Date, default: Date.now },
});

const questionSchema = new Schema<IQuestion>({
  questionTitle: { type: String, required: true },
  questionBody: { type: String, required: true },
  questionTags: { type: [String], required: true },
  noOfAnswers: { type: Number, default: 0 },
  upVote: { type: [String], default: [] },
  downVote: { type: [String], default: [] },
  userPosted: { type: String, required: true },
  userId: { type: String },
  askedOn: { type: Date, default: Date.now },
  pinned: { type: Boolean, default: false },
  isOfficial: { type: Boolean, default: false },
  postType: {
    type: String,
    enum: ["question", "discussion", "blog", "guide", "review", "poem"],
    default: "question",
  },
  language: { type: String, default: "en", trim: true, lowercase: true },
  rating: { type: Number, min: 1, max: 5 },
  coverImage: { type: String, trim: true },
  answer: { type: [answerSchema], default: [] },
}, { collection: "posts" });

// Uses the renamed "posts" MongoDB collection
export const Question: Model<IQuestion> =
  mongoose.models.Question || mongoose.model<IQuestion>("Question", questionSchema);
