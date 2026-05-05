import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // React Leaflet manages an imperative map instance; dev StrictMode double-mounts it.
  devIndicators: false,
  poweredByHeader: false,
  reactStrictMode: false,
};

export default nextConfig;
