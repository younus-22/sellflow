import type { NextConfig } from "next";

// GitHub Pages serves plain files from /sellflow, so it needs a static build.
const pages = process.env.GITHUB_PAGES === "true";
const basePath = pages ? "/sellflow" : "";

const nextConfig: NextConfig = {
  ...(pages && { output: "export" as const, basePath, trailingSlash: true }),
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  // The dev badge covers the bottom navigation on phones. Errors still show.
  devIndicators: false,
  cacheComponents: !pages,
  partialPrefetching: !pages,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
