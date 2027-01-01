export interface TopicMeta {
  slug: string;
  name: string;
  description: string;
}

const CURATED_TOPICS: Record<string, TopicMeta> = {
  announcements: {
    slug: "announcements",
    name: "Announcements",
    description: "Official Quovra updates, product notes, and community news.",
  },
  "quovra-guide": {
    slug: "quovra-guide",
    name: "Quovra Guide",
    description: "How Quovra works, posting tips, and getting the most from AI assistance.",
  },
  "web-development": {
    slug: "web-development",
    name: "Web Development",
    description: "Frontend, backend, frameworks, performance, and modern web apps.",
  },
  nextjs: {
    slug: "nextjs",
    name: "Next.js",
    description: "App Router, Server Components, routing, deployments, and tips.",
  },
  "ai-tools": {
    slug: "ai-tools",
    name: "AI Tools",
    description: "Practical AI apps, workflows, prompts, and everyday productivity tools.",
  },
  "ai-development": {
    slug: "ai-development",
    name: "AI Development",
    description: "Building with LLMs, Gemini, agents, and AI-assisted engineering.",
  },
  programming: {
    slug: "programming",
    name: "Programming",
    description: "Languages, algorithms, debugging, architecture, and craft.",
  },
  productivity: {
    slug: "productivity",
    name: "Productivity",
    description: "Workflows, habits, underrated utilities, and focus systems.",
  },
  apps: {
    slug: "apps",
    name: "Apps",
    description: "Cross-platform recommendations for Android, iOS, Windows, and web.",
  },
  community: {
    slug: "community",
    name: "Community",
    description: "Conversations about building welcoming, high-signal online spaces.",
  },
  "career-growth": {
    slug: "career-growth",
    name: "Career Growth",
    description: "Interviews, learning paths, mentorship, and engineering careers.",
  },
  creative: {
    slug: "creative",
    name: "Creative Writing",
    description: "Poems, short stories, essays, and reflections from the community.",
  },
};

export function formatTopicName(slug: string): string {
  const clean = slug.trim().toLowerCase();
  if (CURATED_TOPICS[clean]) return CURATED_TOPICS[clean].name;
  return clean
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function getTopicMeta(slug: string): TopicMeta {
  const clean = slug.trim().toLowerCase();
  if (CURATED_TOPICS[clean]) return CURATED_TOPICS[clean];
  return {
    slug: clean,
    name: formatTopicName(clean),
    description: `Explore questions, articles, guides, and discussions tagged #${clean}.`,
  };
}
