import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Quovra | Discover. Discuss. Connect.",
    short_name: "Quovra",
    description:
      "Discover ideas, discuss topics, and connect with curious minds. Quovra brings communities, meaningful conversations, and AI-powered insights together.",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f7fb",
    theme_color: "#09090b",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
