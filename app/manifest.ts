import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Quovra | Discover. Discuss. Connect.",
    short_name: "Quovra",
    description:
      "Quovra is an AI-enhanced community platform where people ask questions, share knowledge, publish stories, express creativity, and connect through meaningful conversations.",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f7fb",
    theme_color: "#4f46e5",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
