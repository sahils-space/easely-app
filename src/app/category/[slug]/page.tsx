import React from "react";
import type { Metadata } from "next";
import { appConfig } from "@/config/appConfig";
import { SEED_CATEGORIES } from "@/data/seedData";
import { fetchServerCatalog } from "@/lib/serverCatalog";
import { CategoryDetailClient } from "@/components/category/CategoryDetailClient";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cat = SEED_CATEGORIES.find((c) => c.slug === slug);
  const { products } = await fetchServerCatalog();
  const count = products.filter((p) => p.isActive && p.categorySlug === slug).length;
  const name = cat?.name ?? slug;
  const title = `${name} Online in Jammu & Kashmir | ${appConfig.appName}`;
  const description = `Shop ${count} ${name} products on ${appConfig.appName}. Fast dispatch across Jammu & Kashmir & pan-India with Cash on Delivery and UPI.`;

  return {
    title,
    description,
    alternates: {
      canonical: `/category/${slug}`,
    },
    openGraph: {
      type: "website",
      siteName: appConfig.appName,
      title,
      description,
      url: `https://easely.store/category/${slug}`,
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
  };
}

export default async function CategorySlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cat = SEED_CATEGORIES.find((c) => c.slug === slug);
  const name = cat?.name ?? slug;

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: "https://easely.store/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Categories",
        item: "https://easely.store/categories",
      },
      {
        "@type": "ListItem",
        position: 3,
        name,
        item: `https://easely.store/category/${slug}`,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <CategoryDetailClient slug={slug} />
    </>
  );
}
