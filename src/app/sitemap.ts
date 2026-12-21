import type { MetadataRoute } from "next";
import { SEED_CATEGORIES } from "@/data/seedData";
import { fetchServerCatalog } from "@/lib/serverCatalog";
import { getSellerSlug } from "@/lib/shopWindows";

export const dynamic = "force-dynamic";

const BASE_URL = "https://easely.store";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${BASE_URL}/`, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${BASE_URL}/categories`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE_URL}/faqs`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE_URL}/privacy-policy`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
    { url: `${BASE_URL}/terms`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
    { url: `${BASE_URL}/refund-policy`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
  ];

  const { products, sellers } = await fetchServerCatalog();

  const activeSellers = sellers.filter(
    (s) => s.status === "active" && !s.isPaused
  );
  const activeSellerIds = new Set(activeSellers.map((s) => s.id));
  const activeProducts = products.filter(
    (p) => p.isActive && activeSellerIds.has(p.sellerId)
  );

  const categoryRoutes: MetadataRoute.Sitemap = SEED_CATEGORIES.filter(
    (c) =>
      c.slug !== "groceries" ||
      activeProducts.some((p) => p.categorySlug === "groceries")
  ).map((c) => ({
    url: `${BASE_URL}/category/${encodeURIComponent(c.slug)}`,
    lastModified: now,
    changeFrequency: "daily",
    priority: 0.85,
  }));

  const shopRoutes: MetadataRoute.Sitemap = activeSellers.map((seller) => ({
    url: `${BASE_URL}/shop/${encodeURIComponent(getSellerSlug(seller, sellers))}`,
    lastModified: now,
    changeFrequency: "daily",
    priority: 0.85,
  }));

  const productRoutes: MetadataRoute.Sitemap = activeProducts.map((p) => ({
    url: `${BASE_URL}/product/${encodeURIComponent(p.slug)}`,
    lastModified: p.createdAt ? new Date(p.createdAt) : now,
    changeFrequency: "daily",
    priority: 0.8,
  }));

  return [...staticRoutes, ...categoryRoutes, ...shopRoutes, ...productRoutes];
}
