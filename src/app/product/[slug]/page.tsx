import React from "react";
import type { Metadata } from "next";
import { appConfig } from "@/config/appConfig";
import { fetchServerCatalog } from "@/lib/serverCatalog";
import { ProductDetailClient } from "@/components/product/ProductDetailClient";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { products } = await fetchServerCatalog();
  const product = products.find((p) => p.slug === slug);

  if (!product) {
    return {
      title: `Product Details | ${appConfig.appName}`,
      description: appConfig.tagline,
    };
  }

  const primary = product.variants[0];
  const price = primary?.price ?? 0;
  const inStock = (primary?.stock ?? 0) > 0;
  const deliveryTag = product.deliveryType === "free" ? " • Free Delivery" : "";
  const stockTag = inStock ? "In Stock" : "Out of Stock";
  const title = `${product.title} — ₹${price.toLocaleString("en-IN")}${deliveryTag}`;
  const description = `${stockTag}${deliveryTag} • ${product.description || appConfig.tagline}`;
  const rawImage = product.images[0] || "";
  const image = rawImage && !rawImage.startsWith("data:") ? rawImage : "/icons/icon-512.svg";

  return {
    title,
    description,
    openGraph: {
      type: "website",
      siteName: appConfig.appName,
      title,
      description,
      url: `https://easely.store/product/${product.slug}`,
      images: [
        {
          url: image,
          alt: product.title,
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

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { products } = await fetchServerCatalog();
  const product = products.find((p) => p.slug === slug);
  const primary = product?.variants[0];

  const jsonLd = product
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.title,
        image: product.images,
        description: product.description,
        brand: {
          "@type": "Brand",
          name: product.brand || appConfig.appName,
        },
        offers: {
          "@type": "Offer",
          url: `https://easely.store/product/${product.slug}`,
          priceCurrency: "INR",
          price: primary?.price ?? 0,
          availability:
            (primary?.stock ?? 0) > 0
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
        },
      }
    : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <ProductDetailClient key={slug} slug={slug} />
    </>
  );
}
