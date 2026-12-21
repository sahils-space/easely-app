import { Product, Seller } from "@/types/store";
import { SEED_PRODUCTS, SEED_SELLERS } from "@/data/seedData";
import { mapDbSellerToClient } from "@/lib/sellerPrefsCodec";

export interface ServerCatalog {
  products: Product[];
  sellers: Seller[];
}

export async function fetchServerCatalog(): Promise<ServerCatalog> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return { products: SEED_PRODUCTS, sellers: SEED_SELLERS };
  }

  try {
    const [prodRes, sellRes] = await Promise.all([
      fetch(`${url}/rest/v1/products?select=*`, {
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
        next: { revalidate: 60 },
      }),
      fetch(`${url}/rest/v1/sellers?select=*`, {
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
        next: { revalidate: 60 },
      }),
    ]);

    if (!prodRes.ok || !sellRes.ok) {
      return { products: SEED_PRODUCTS, sellers: SEED_SELLERS };
    }

    const [prodRows, sellRows] = (await Promise.all([
      prodRes.json(),
      sellRes.json(),
    ])) as [Array<Record<string, unknown>>, Array<Record<string, unknown>>];

    const products: Product[] = prodRows.map((p) => {
      const rawSpecs = (p.specs ?? {}) as Record<string, string>;
      const deliveryType = rawSpecs._deliveryType === "free" ? "free" : "standard";
      const cleanSpecs = { ...rawSpecs };
      delete cleanSpecs._deliveryType;
      return {
        id: String(p.id),
        slug: String(p.slug),
        sellerId: String(p.seller_id),
        title: String(p.title),
        brand: String(p.brand ?? ""),
        categorySlug: p.category_slug as Product["categorySlug"],
        subcategory: String(p.subcategory ?? ""),
        description: String(p.description ?? ""),
        highlights: Array.isArray(p.highlights) ? (p.highlights as string[]) : [],
        specs: cleanSpecs,
        deliveryType,
        images: Array.isArray(p.images) ? (p.images as string[]) : [],
        variants: Array.isArray(p.variants) ? (p.variants as Product["variants"]) : [],
        rating: Number(p.rating ?? 4.5),
        reviewCount: Number(p.review_count ?? 0),
        reviews: Array.isArray(p.reviews) ? (p.reviews as Product["reviews"]) : [],
        tags: Array.isArray(p.tags) ? (p.tags as string[]) : [],
        quickDelivery: Boolean(p.quick_delivery),
        isActive: Boolean(p.is_active),
        createdAt: String(p.created_at ?? ""),
      };
    });

    const sellers: Seller[] = sellRows.map((s) => mapDbSellerToClient(s));
    return { products, sellers };
  } catch {
    return { products: SEED_PRODUCTS, sellers: SEED_SELLERS };
  }
}
