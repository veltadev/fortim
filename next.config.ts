import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Allow dev HMR / _next resources when opening the site from this machine’s LAN IP on your phone */
  allowedDevOrigins: ["192.168.0.157"],
};

export default nextConfig;
