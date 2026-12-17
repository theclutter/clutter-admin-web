import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/** Where listing photos and avatars can load from: Cloudinary, the API's local uploads (dev), demo images. */
function imageSources() {
  const sources = new Set(["https://res.cloudinary.com", "https://picsum.photos", "https://fastly.picsum.photos", "https://lh3.googleusercontent.com"]);
  try {
    if (process.env.THECLUTTER_API_URL) sources.add(new URL(process.env.THECLUTTER_API_URL).origin);
  } catch {
    // Reported by /api/health.
  }
  return [...sources].join(" ");
}

/**
 * The browser only talks to this site (`/api/*` proxies to the API), so connections stay on
 * 'self'. Next.js injects inline bootstrap scripts, hence 'unsafe-inline' for scripts;
 * 'unsafe-eval' is needed only by the dev server.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${imageSources()}`,
  "font-src 'self'",
  `connect-src 'self'${isDev ? " ws:" : ""}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const nextConfig: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]),
        ],
      },
    ];
  },
};

export default nextConfig;
