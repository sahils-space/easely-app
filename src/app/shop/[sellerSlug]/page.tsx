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

  const productCount = products.filter(
    (p) => p.sellerId === seller.id && p.isActive
  ).length;
  const verifiedBadge = seller.isOfficialVerified ? "Official Verified ✓ • " : "";
  const title = `${seller.storeName}${seller.isOfficialVerified ? " (Official Verified)" : ""} | ${appConfig.appName}`;
  const description = `${verifiedBadge}${productCount} products available • ${seller.bio || `Shop directly from ${seller.storeName} on ${appConfig.appName}.`}`;
  const rawImage = seller.bannerUrl || seller.logoUrl || "";
  const firstProductImage =
    products.find(
      (p) => p.sellerId === seller.id && p.isActive && p.images[0] && !p.images[0].startsWith("data:")
    )?.images[0] || "";
  const image =
    rawImage && !rawImage.startsWith("data:")
      ? rawImage
      : firstProductImage || "/icons/icon-512.svg";

  return {
    title,
    description,
    openGraph: {
      type: "website",
      siteName: appConfig.appName,
      title,
      description,
      url: `https://easely.store/shop/${getSellerSlug(seller, sellers)}`,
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

export default async function SellerBrandShopPage() {
  return <SellerBrandShopClient />;
}
