import fs from "fs";
import path from "path";
import crypto from "crypto";
import mongoose from "mongoose";

// Load .env manually so the script works standalone without extra packages
const envPath = path.join(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].trim().replace(/^["']|["']$/g, "");
    }
  }
}

const uri = process.env.DATABASE_URL;
const dbName = process.env.DATABASE_NAME || "quovra";
if (!uri) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

const STARTER_QUESTIONS = [
  {
    questionTitle: "Welcome to Quovra! Start Here",
    questionBody:
      "Welcome to Quovra — where human curiosity meets AI intelligence. Browse topics, ask thoughtful questions, share real-world perspectives, and use Quovra AI whenever you want an instant streaming insight alongside community replies.",
    questionTags: ["announcements", "quovra-guide"],
    pinned: true,
    isOfficial: true,
    answer: [
      {
        answerBody:
          "Start by checking the How It Works guide in the sidebar, press Ctrl/Cmd + K anytime to search questions or #topics, and jump into any starter discussion below!",
        userAnswered: "Quovra Team",
      },
    ],
  },
  {
    questionTitle: "How Quovra Works: Community + AI",
    questionBody:
      "What is Quovra, and how is it different from traditional Q&A platforms? Every thread combines community discussions with clearly labeled streaming Gemini AI answers so you can get unstuck fast while still valuing human experience.",
    questionTags: ["quovra-guide", "announcements"],
    pinned: true,
    isOfficial: true,
    answer: [
      {
        answerBody:
          "Community answers and AI-generated content are always kept visually separate. Inside any thread, click 'Get AI Answer' to stream a grounded response — and treat it as a starting point alongside real replies.",
        userAnswered: "Quovra Team",
      },
    ],
  },
  {
    questionTitle: "How do I ask a good question on Quovra?",
    questionBody:
      "Share what tips help you write clear, answerable questions — from specific titles and minimal context to picking the right #topics.",
    questionTags: ["quovra-guide", "community"],
    pinned: false,
    isOfficial: true,
    answer: [],
  },
  {
    questionTitle: "What are your favorite AI tools for everyday productivity?",
    questionBody:
      "Beyond basic chat, which AI tools genuinely save you time each week for writing, coding, research, or organizing notes?",
    questionTags: ["ai-tools", "productivity"],
    pinned: false,
    isOfficial: true,
    answer: [],
  },
  {
    questionTitle: "Is AI making developers more productive or more dependent?",
    questionBody:
      "How do you balance using AI coding assistants for speed while still keeping strong debugging, architecture, and fundamentals sharp?",
    questionTags: ["ai-development", "programming"],
    pinned: false,
    isOfficial: true,
    answer: [],
  },
  {
    questionTitle: "Next.js vs Astro: Which would you choose for a content-heavy website?",
    questionBody:
      "For a docs site, blog, or marketing site with a few interactive islands, what trade-offs push you toward Astro vs Next.js App Router?",
    questionTags: ["web-development", "nextjs"],
    pinned: false,
    isOfficial: true,
    answer: [],
  },
  {
    questionTitle: "What's one programming concept you wish you understood earlier?",
    questionBody:
      "Closures, event loops, caching, database indexing, async error handling — what finally clicked and changed how you write code?",
    questionTags: ["programming", "career-growth"],
    pinned: false,
    isOfficial: true,
    answer: [],
  },
  {
    questionTitle: "Which applications sync best across Android, iOS, Windows, and the web?",
    questionBody:
      "Looking for recommendations for notes, tasks, bookmarks, and read-it-later apps that feel fast and reliable across every device.",
    questionTags: ["apps", "productivity"],
    pinned: false,
    isOfficial: true,
    answer: [],
  },
  {
    questionTitle: "What's your favorite underrated productivity tool?",
    questionBody:
      "Share a lesser-known app, browser extension, CLI utility, or workflow habit that quietly became essential in your daily setup.",
    questionTags: ["productivity", "apps"],
    pinned: false,
    isOfficial: true,
    answer: [],
  },
  {
    questionTitle: "What makes an online community genuinely useful?",
    questionBody:
      "Think about the best forums or developer communities you've been part of — what keeps discussions welcoming, high-signal, and worth returning to?",
    questionTags: ["community", "announcements"],
    pinned: false,
    isOfficial: true,
    answer: [],
  },
];

(async () => {
  await mongoose.connect(uri, { dbName });
  const db = mongoose.connection.db;
  const usersCol = db.collection("users");
  const questionsCol = db.collection("questions");

  let team = await usersCol.findOne({ email: "team@quovra.app" });
  if (!team) {
    const res = await usersCol.insertOne({
      name: "Quovra Team",
      email: "team@quovra.app",
      // Non-login random hash placeholder for the official system account
      password: crypto.randomBytes(32).toString("hex"),
      about: "Official Quovra Team account sharing announcements, guides, and starter discussions.",
      tags: ["announcements", "quovra-guide", "community"],
      joinedOn: new Date(),
    });
    team = { _id: res.insertedId, name: "Quovra Team" };
    console.log("Created official Quovra Team user:", res.insertedId.toString());
  }

  const teamId = team._id.toString();
  let inserted = 0;

  for (let i = 0; i < STARTER_QUESTIONS.length; i++) {
    const q = STARTER_QUESTIONS[i];
    const answers = q.answer.map((a) => ({
      _id: new mongoose.Types.ObjectId(),
      answerBody: a.answerBody,
      userAnswered: a.userAnswered,
      userId: teamId,
      answeredOn: new Date(Date.now() - (STARTER_QUESTIONS.length - i) * 3600_000),
    }));

    const res = await questionsCol.updateOne(
      { questionTitle: q.questionTitle },
      {
        $setOnInsert: {
          questionTitle: q.questionTitle,
          questionBody: q.questionBody,
          questionTags: q.questionTags,
          noOfAnswers: answers.length,
          upVote: [],
          downVote: [],
          userPosted: "Quovra Team",
          userId: teamId,
          askedOn: new Date(Date.now() - (STARTER_QUESTIONS.length - i) * 3600_000),
          pinned: q.pinned,
          isOfficial: q.isOfficial,
          answer: answers,
        },
      },
      { upsert: true }
    );

    if (res.upsertedCount > 0) inserted++;
  }

  console.log(`Seed complete on db "${dbName}": inserted ${inserted} new starter discussions (total checked: ${STARTER_QUESTIONS.length}).`);
  await mongoose.disconnect();
})();
