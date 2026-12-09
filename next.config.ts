import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // repomix starts worker threads by file path and loads tree-sitter grammars from disk, so it can't be bundled.
  serverExternalPackages: ["repomix"],
  outputFileTracingIncludes: {
    "/api/submission/analyze": ["./node_modules/@repomix/tree-sitter-wasms/out/*.wasm", "./node_modules/web-tree-sitter/*.wasm"],
  },
  experimental: {
    // ~10 KB of Tailwind CSS ships inside the HTML, so first paint doesn't wait for a stylesheet request.
    inlineCss: true,
  },
};

export default nextConfig;
