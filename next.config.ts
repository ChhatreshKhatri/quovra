import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/tags",
        destination: "/topics",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
