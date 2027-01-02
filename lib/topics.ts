export interface TopicMeta {
  slug: string;
  name: string;
  description: string;
  related?: string[];
}

const CURATED_TOPICS: Record<string, TopicMeta> = {
  announcements: {
    slug: "announcements",
    name: "Announcements",
    description: "Official Quovra updates, product notes, and community news.",
    related: ["quovra-guide", "community"],
  },
  "quovra-guide": {
    slug: "quovra-guide",
    name: "Quovra Guide",
    description: "How Quovra works, posting tips, and getting the most from AI assistance.",
    related: ["announcements", "community", "ai-tools"],
  },
  "web-development": {
    slug: "web-development",
    name: "Web Development",
    description: "Frontend, backend, frameworks, performance, and modern web apps.",
    related: ["nextjs", "programming", "ai-development"],
  },
  nextjs: {
    slug: "nextjs",
    name: "Next.js",
    description: "App Router, Server Components, routing, deployments, and tips.",
    related: ["web-development", "programming", "ai-development"],
  },
  "ai-tools": {
    slug: "ai-tools",
    name: "AI Tools",
    description: "Practical AI apps, workflows, prompts, and everyday productivity tools.",
    related: ["ai-development", "productivity", "apps"],
  },
  "ai-development": {
    slug: "ai-development",
    name: "AI Development",
    description: "Building with LLMs, Gemini, agents, and AI-assisted engineering.",
    related: ["ai-tools", "programming", "web-development"],
  },
  programming: {
    slug: "programming",
    name: "Programming",
    description: "Languages, algorithms, debugging, architecture, and craft.",
    related: ["web-development", "nextjs", "career-growth"],
  },
  productivity: {
    slug: "productivity",
    name: "Productivity",
    description: "Workflows, habits, underrated utilities, and focus systems.",
    related: ["apps", "ai-tools", "career-growth"],
  },
  apps: {
    slug: "apps",
    name: "Apps",
    description: "Cross-platform recommendations for Android, iOS, Windows, and web.",
    related: ["productivity", "ai-tools", "web-development"],
  },
  community: {
    slug: "community",
    name: "Community",
    description: "Conversations about building welcoming, high-signal online spaces.",
    related: ["announcements", "quovra-guide", "creative"],
  },
  "career-growth": {
    slug: "career-growth",
    name: "Career Growth",
    description: "Interviews, learning paths, mentorship, and engineering careers.",
    related: ["programming", "productivity", "community"],
  },
  creative: {
    slug: "creative",
    name: "Creative Writing",
    description: "Poems, short stories, essays, and reflections from the community.",
    related: ["community", "productivity"],
  },
};

export function getRelatedTopics(slug: string): TopicMeta[] {
  const clean = slug.trim().toLowerCase();
  const related = CURATED_TOPICS[clean]?.related ?? [];
  return related.map((r) => getTopicMeta(r));
}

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
