import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@datagurukul/design-tokens", "@datagurukul/contracts"],
  outputFileTracingRoot: path.join(__dirname, "../../"),
};

export default nextConfig;
