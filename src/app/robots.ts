import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/seller",
          "/checkout",
          "/orders",
          "/account",
          "/api/",
        ],
      },
    ],
    sitemap: "https://easely.store/sitemap.xml",
  };
}
