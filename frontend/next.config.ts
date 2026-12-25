import type { NextConfig } from "next";

type RemotePattern = {
  protocol?: "http" | "https";
  hostname: string;
  port?: string;
  pathname?: string;
};

/** Allow next/image to load CMS media through the API /img proxy. */
function imgRemotePatterns(): RemotePattern[] {
  const patterns: RemotePattern[] = [
    { protocol: "http", hostname: "localhost", port: "4000", pathname: "/img/**" },
    { protocol: "http", hostname: "127.0.0.1", port: "4000", pathname: "/img/**" },
  ];

  const api = process.env.NEXT_PUBLIC_API_URL;
  if (api) {
    try {
      const url = new URL(api);
      // API is …/api; media lives on the same origin at /img/…
      patterns.push({
        protocol: url.protocol.replace(":", "") as "http" | "https",
        hostname: url.hostname,
        ...(url.port ? { port: url.port } : {}),
        pathname: "/img/**",
      });
    } catch {
      // ignore malformed env
    }
  }

  // Media CDN (CloudFront / S3 public URL) that the API writes into media URLs.
  const cdn = process.env.NEXT_PUBLIC_MEDIA_URL;
  if (cdn && URL.canParse(cdn)) {
    const url = new URL(cdn);
    patterns.push({
      protocol: url.protocol.replace(":", "") as "http" | "https",
      hostname: url.hostname,
      ...(url.port ? { port: url.port } : {}),
      pathname: "/**",
    });
  }

  return patterns;
}

const apiHost = (() => {
  try {
    return process.env.NEXT_PUBLIC_API_URL ? new URL(process.env.NEXT_PUBLIC_API_URL).hostname : "localhost";
  } catch {
    return "localhost";
  }
})();

const nextConfig: NextConfig = {
  // Self-contained server bundle for the Docker image (see frontend/Dockerfile).
  output: "standalone",
  cacheComponents: true,
  // Development only: print every server-side API call (full URL) in the `next dev` terminal.
  // The storefront fetches the API on the server, so these calls never appear in the browser's Network tab.
  logging: { fetches: { fullUrl: true } },
  partialPrefetching: true,
  // Development only: `next dev` blocks its scripts for any host but localhost, so a phone or
  // tablet opening http://<LAN IP>:3000 got the HTML with no JavaScript (no buttons worked).
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.*.*.*", "*.local"],
  images: {
    qualities: [75, 95, 100],
    formats: ["image/avif", "image/webp"],
    // Media keys are unique per upload, so optimised variants can be cached for a month.
    minimumCacheTTL: 2678400,
    // Next 16 blocks optimizer fetches to private IPs (localhost API /img) unless allowed.
    dangerouslyAllowLocalIP: apiHost === "localhost" || apiHost === "127.0.0.1",
    remotePatterns: imgRemotePatterns(),
  },
  // Originals are up to 30 MB. With several asked for at once, the default 7 seconds left some photos blank.
  experimental: { imgOptTimeoutInSeconds: 45 },
  // Old storefront URLs → the redesigned routes.
  async redirects() {
    return [
      { source: "/products", destination: "/shop", permanent: true },
      // Old product URLs; /product/<code> resolves to the slug from API data on the page itself.
      { source: "/product_detail/:id", destination: "/product/:id", permanent: true },
      // The crafts pages were removed; saved links go to the house page.
      { source: "/crafts/:path*", destination: "/world-of-kesari", permanent: false },
      { source: "/atelier", destination: "/appointments", permanent: true },
      // Categories renamed or folded into the five (Sarees, Lehengas, Dresses, Kurta Sets, Sherwani).
      { source: "/shop/dresses-sets", destination: "/shop/dresses", permanent: true },
      { source: "/shop/sherwanis", destination: "/shop/sherwani", permanent: true },
      { source: "/womenswear", destination: "/shop/womenswear", permanent: false },
      { source: "/shop/:old(indo-western|bundi-sets|bandhgalas)", destination: "/shop/kurta-sets", permanent: true },
    ];
  },
  // The old /menswear address shows the same page instead of redirecting: /shop/menswear used to redirect
  // here for good, and a browser that remembers it would go back and forth between the two for ever.
  async rewrites() {
    return [{ source: "/menswear", destination: "/shop/menswear" }];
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
