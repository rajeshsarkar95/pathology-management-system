import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";

/** @param {string} phase */
const nextConfig = (phase) => ({
  distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
  experimental: {
    serverComponentsExternalPackages: ["mongoose"],
  },
  images: {
    domains: ["lalpathology.in"],
  },
});

export default nextConfig;
