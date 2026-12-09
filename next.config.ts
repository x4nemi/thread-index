import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export: the app has no server code (saved colors live in localStorage), so it is
  // built to plain files in `out/` and hosted on Azure Static Web Apps.
  // `cacheComponents` and `partialPrefetching` are not supported with static exports.
  output: "export",
  // Emit /palettes/index.html so any static host serves /palettes without rewrites.
  trailingSlash: true,
};

export default nextConfig;
