import type { MetadataRoute } from "next";

const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://verdict-demo.vercel.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/sign-in", "/login", "/judge", "/docs", "/status"],
      disallow: ["/settings", "/api/"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
