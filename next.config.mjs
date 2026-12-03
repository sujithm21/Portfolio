/** @type {import('next').NextConfig} */
const nextConfig = {
  images: { unoptimized: true },
  // Do not write an AGENTS.md into the repo when the dev server starts.
  agentRules: false,
};

export default nextConfig;
