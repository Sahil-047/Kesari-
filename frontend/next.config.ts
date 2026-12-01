import type { NextConfig } from "next";
import seed from "./src/lib/store/seed.json";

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
  partialPrefetching: true,
  images: {
    qualities: [75, 95, 100],
    formats: ["image/avif", "image/webp"],
    // Media keys are unique per upload, so optimised variants can be cached for a month.
    minimumCacheTTL: 2678400,
    // Next 16 blocks optimizer fetches to private IPs (localhost API /img) unless allowed.
    dangerouslyAllowLocalIP: apiHost === "localhost" || apiHost === "127.0.0.1",
    remotePatterns: imgRemotePatterns(),
  },
  // Old storefront URLs → the redesigned routes.
  async redirects() {
    return [
      { source: "/products", destination: "/shop", permanent: true },
      // Lookbook codes (KES-001) → product slugs, from the old and new paths.
      ...seed.pieces.flatMap((p) => [
        { source: `/product_detail/${p.code}`, destination: `/product/${p.slug}`, permanent: true },
        { source: `/product/${p.code}`, destination: `/product/${p.slug}`, permanent: true },
      ]),
      { source: "/product_detail/:id", destination: "/product/:id", permanent: true },
      { source: "/atelier", destination: "/appointments", permanent: true },
    ];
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
