import type { PostType } from "@/lib/postTypes";

export interface UserProfile {
  _id: string;
  name: string;
  username?: string;
  email?: string;
  emailVerified?: boolean;
  about?: string;
  tags: string[];
  joinedOn: string;
}

export interface AuthSession {
  result: UserProfile;
  token: string;
}

export interface AnswerItem {
  _id: string;
  answerBody: string;
  userAnswered: string;
  userId?: string;
  answeredOn: string;
}

export interface QuestionItem {
  _id: string;
  questionTitle: string;
  questionBody: string;
  questionTags: string[];
  noOfAnswers: number;
  upVote: string[];
  downVote: string[];
  userPosted: string;
  userId?: string;
  askedOn: string;
  pinned?: boolean;
  isOfficial?: boolean;
  postType?: PostType;
  language?: string;
  rating?: number;
  coverImage?: string;
  answer: AnswerItem[];
}
