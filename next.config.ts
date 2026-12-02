import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  experimental: {
    // ~10 KB of Tailwind CSS ships inside the HTML, so first paint doesn't wait for a stylesheet request.
    inlineCss: true,
  },
};

export default nextConfig;
