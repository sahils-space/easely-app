import React from "react";
import type { Metadata } from "next";
import { appConfig } from "@/config/appConfig";
import { fetchServerCatalog } from "@/lib/serverCatalog";
import { findSellerBySlug, getSellerSlug } from "@/lib/shopWindows";
import SellerBrandShopClient from "@/components/shop/SellerBrandShopClient";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ sellerSlug: string }>;
}): Promise<Metadata> {
  const { sellerSlug } = await params;
  const decodedSlug = decodeURIComponent(sellerSlug ?? "");
  const { products, sellers } = await fetchServerCatalog();
  const seller = findSellerBySlug(sellers, decodedSlug);

  if (!seller) {
    return {
      title: `Brand Store | ${appConfig.appName}`,
      description: appConfig.tagline,
    };
  }

  const slug = getSellerSlug(seller, sellers);
  const storeProducts = products.filter((p) => p.sellerId === seller.id && p.isActive);
  const categoriesSummary = Array.from(
    new Set(storeProducts.map((p) => p.subcategory || p.categorySlug).filter(Boolean))
  )
    .slice(0, 3)
    .join(", ");
  const verifiedBadge = seller.isOfficialVerified ? "Official Verified Store on Easely • " : "";
  const title = `${seller.storeName} — Official Verified Store on ${appConfig.appName}`;
  const description = `${verifiedBadge}${storeProducts.length} products${categoriesSummary ? ` across ${categoriesSummary}` : ""} • ${seller.bio || `Shop directly from ${seller.storeName} on ${appConfig.appName}.`}`;
  const rawImage = seller.bannerUrl || seller.logoUrl || "";
  const firstProductImage =
    storeProducts.find((p) => p.images[0] && !p.images[0].startsWith("data:"))
      ?.images[0] || "";
  const image =
    rawImage && !rawImage.startsWith("data:")
      ? rawImage
      : firstProductImage || "/icons/icon-512.svg";

  return {
    title,
    description,
    alternates: {
      canonical: `/shop/${slug}`,
    },
    openGraph: {
      type: "website",
      siteName: appConfig.appName,
      title,
      description,
      url: `https://easely.store/shop/${slug}`,
      images: [
        {
          url: image,
          alt: seller.storeName,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

export default async function SellerBrandShopPage({
  params,
}: {
  params: Promise<{ sellerSlug: string }>;
}) {
  const { sellerSlug } = await params;
  const decodedSlug = decodeURIComponent(sellerSlug ?? "");
  const { sellers } = await fetchServerCatalog();
  const seller = findSellerBySlug(sellers, decodedSlug);
  const slug = seller ? getSellerSlug(seller, sellers) : decodedSlug;

  const jsonLd = seller
    ? [
        {
          "@context": "https://schema.org",
          "@type": "Store",
          name: seller.storeName,
          url: `https://easely.store/shop/${slug}`,
          description:
            seller.bio || `Shop ${seller.storeName} on ${appConfig.appName}.`,
        },
        {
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
              name: "Brand Stores",
              item: "https://easely.store/categories",
            },
            {
              "@type": "ListItem",
              position: 3,
              name: seller.storeName,
              item: `https://easely.store/shop/${slug}`,
            },
          ],
        },
      ]
    : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <SellerBrandShopClient />
    </>
  );
}
