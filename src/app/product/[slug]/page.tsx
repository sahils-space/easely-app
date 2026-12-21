import React from "react";
import type { Metadata } from "next";
import { appConfig } from "@/config/appConfig";
import { SEED_CATEGORIES } from "@/data/seedData";
import { fetchServerCatalog } from "@/lib/serverCatalog";
import { ProductDetailClient } from "@/components/product/ProductDetailClient";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { products, sellers } = await fetchServerCatalog();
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
  const seller = sellers.find((s) => s.id === product.sellerId);
  const deliveryTag = product.deliveryType === "free" ? " • Free Delivery" : "";
  const stockTag = inStock ? "In Stock" : "Out of Stock";
  const sellerTag = seller ? ` • ${seller.storeName}` : "";
  const title = `${product.title}${sellerTag} — ₹${price.toLocaleString("en-IN")}${deliveryTag}`;
  const description = `${stockTag}${deliveryTag} • ${product.description || appConfig.tagline}`;
  const rawImage = product.images[0] || "";
  const image = rawImage && !rawImage.startsWith("data:") ? rawImage : "/icons/icon-512.svg";

  return {
    title,
    description,
    alternates: {
      canonical: `/product/${product.slug}`,
    },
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
  const { products, sellers } = await fetchServerCatalog();
  const product = products.find((p) => p.slug === slug);
  const primary = product?.variants[0];
  const seller = product ? sellers.find((s) => s.id === product.sellerId) : undefined;
  const cat = product ? SEED_CATEGORIES.find((c) => c.slug === product.categorySlug) : undefined;

  const hasVerifiedReviews = Boolean(product && product.reviews.length > 0);
  const productJsonLd = product
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.title,
        image: product.images.filter((img) => !img.startsWith("data:")),
        description: product.description,
        brand: {
          "@type": "Brand",
          name: product.brand || seller?.storeName || appConfig.appName,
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
          ...(seller
            ? {
                seller: {
                  "@type": "Organization",
                  name: seller.storeName,
                },
              }
            : {}),
        },
        ...(hasVerifiedReviews
          ? {
              aggregateRating: {
                "@type": "AggregateRating",
                ratingValue: product.rating,
                reviewCount: product.reviews.length,
              },
              review: product.reviews.slice(0, 5).map((r) => ({
                "@type": "Review",
                author: {
                  "@type": "Person",
                  name: r.authorName,
                },
                reviewRating: {
                  "@type": "Rating",
                  ratingValue: r.rating,
                },
                reviewBody: r.comment,
                datePublished: r.createdAt,
              })),
            }
          : {}),
      }
    : null;

  const breadcrumbJsonLd = product
    ? {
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
            name: cat?.name ?? product.categorySlug,
            item: `https://easely.store/category/${product.categorySlug}`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: product.title,
            item: `https://easely.store/product/${product.slug}`,
          },
        ],
      }
    : null;

  return (
    <>
      {productJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
        />
      )}
      {breadcrumbJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
        />
      )}
      <ProductDetailClient key={slug} slug={slug} />
    </>
  );
}
