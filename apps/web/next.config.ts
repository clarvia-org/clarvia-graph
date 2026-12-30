import type { NextConfig } from "next";
import {
  ASK_PATH_REDIRECTS,
  CARE_REDIRECTS,
  LANGUAGE_REDIRECTS,
  LEGACY_GUIDANCE_REDIRECTS,
  MEMBERSHIP_REDIRECTS,
  RESEARCH_REDIRECTS,
  RESOURCES_REDIRECTS,
  SERVICES_REDIRECTS,
} from "./src/lib/i18n";
import {
  API_NO_STORE_HEADER_LIST,
  SECURITY_HEADERS,
  STATIC_CDN_CACHE_HEADER,
  STATIC_CDN_CACHE_SOURCE,
} from "./src/lib/security-headers";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    globalNotFound: true,
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "flagcdn.com",
        port: "",
        pathname: "/**",
      },
    ],
  },
  async headers() {
    return [
      {
        source: STATIC_CDN_CACHE_SOURCE,
        headers: [STATIC_CDN_CACHE_HEADER],
      },
      {
        source: "/api/:path*",
        headers: [...API_NO_STORE_HEADER_LIST],
      },
      {
        source: "/(.*)",
        headers: [...SECURITY_HEADERS],
      },
    ];
  },
  async redirects() {
    return [
      ...LANGUAGE_REDIRECTS,
      ...ASK_PATH_REDIRECTS,
      ...LEGACY_GUIDANCE_REDIRECTS,
      ...RESEARCH_REDIRECTS,
      ...RESOURCES_REDIRECTS,
      ...SERVICES_REDIRECTS,
      ...MEMBERSHIP_REDIRECTS,
      ...CARE_REDIRECTS,
    ];
  },
};

export default nextConfig;
