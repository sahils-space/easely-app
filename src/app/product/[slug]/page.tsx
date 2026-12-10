import React from "react";
import type { Metadata } from "next";
import { appConfig } from "@/config/appConfig";
import { SEED_PRODUCTS } from "@/data/seedData";
import { ProductDetailClient } from "@/components/product/ProductDetailClient";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = SEED_PRODUCTS.find((p) => p.slug === slug);
  return {
    title: product ? product.title : `Product Details | ${appConfig.appName}`,
    description: product?.description ?? appConfig.tagline,
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <ProductDetailClient key={slug} slug={slug} />;
}
