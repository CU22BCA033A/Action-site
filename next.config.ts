import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
function hostOf(url: string | undefined): string | null {
  try {
    return url ? new URL(url).hostname : null;
  } catch {
    return null;
  }
}
const supabaseHost = hostOf(supabaseUrl);

const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=(), browsing-topics=()",
  },
];

const nextConfig: NextConfig = {
  // Every page here is per-request live data behind a nonce-based CSP, so the
  // classic dynamic model is used instead of Cache Components. See docs/decisions.md.
  cacheComponents: false,
  poweredByHeader: false,
  reactStrictMode: true,
  serverExternalPackages: ["@node-rs/argon2", "sharp", "@react-pdf/renderer"],
  // The player card route reads its fonts from disk; ship them with that function.
  outputFileTracingIncludes: {
    "/api/auctions/[slug]/card/[auctionPlayerId]": ["./src/assets/card/**", "./src/assets/brand/emblem-256.png"],
    "/api/auctions/[slug]/export/squads-pdf": ["./src/assets/card/**", "./src/assets/brand/emblem-256.png"],
    "/api/auctions/[slug]/export/results-pdf": ["./src/assets/card/**", "./src/assets/brand/emblem-256.png"],
    "/api/auctions/[slug]/squad-image/[teamId]": ["./src/assets/card/**", "./src/assets/brand/emblem-256.png"],
  },
  experimental: {
    serverActions: { bodySizeLimit: "4mb" },
    // Upgrades are done deliberately and tested; do not let `next dev` stop
    // or rewrite AGENTS.md with upgrade prompts.
    agentUpgrade: false,
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: supabaseHost
      ? [{ protocol: "https", hostname: supabaseHost, pathname: "/storage/v1/object/public/**" }]
      : [],
    localPatterns: [{ pathname: "/media/**" }, { pathname: "/brand/**" }, { pathname: "/screens/**" }],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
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
