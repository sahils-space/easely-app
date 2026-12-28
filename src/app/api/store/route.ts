import { NextRequest, NextResponse } from "next/server";
import { StoreSnapshot } from "@/types/store";
import { isOwnerRequest } from "@/lib/adminSession";
import { encodeSellerWarnings, mapDbSellerToClient } from "@/lib/sellerPrefsCodec";
import { mapDbCouponToClient } from "@/lib/couponCodec";
import { DEFAULT_PLATFORM_SETTINGS } from "@/services/storeService";
import { DEFAULT_COD_RULES } from "@/lib/codRules";

export const dynamic = "force-dynamic";

function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return { url, serviceKey };
}

async function sbFetch(
  url: string,
  serviceKey: string,
  path: string,
  init?: RequestInit
) {
  return fetch(`${url}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
}

export async function GET() {
  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json({ cloudEnabled: false });
  }

  try {
    const [prodRes, sellRes, ordRes, payRes, rptRes, cpnRes] = await Promise.all([
      sbFetch(env.url, env.serviceKey, "products?select=*"),
      sbFetch(env.url, env.serviceKey, "sellers?select=*"),
      sbFetch(env.url, env.serviceKey, "orders?select=*&order=created_at.desc"),
      sbFetch(env.url, env.serviceKey, "payout_ledger?select=*&order=created_at.desc"),
      sbFetch(env.url, env.serviceKey, "product_reports?select=*&order=created_at.desc"),
      sbFetch(env.url, env.serviceKey, "coupons?select=*"),
    ]);

    if (!prodRes.ok || !sellRes.ok) {
      return NextResponse.json({
        cloudEnabled: true,
        tablesReady: false,
      });
    }

    const [products, sellers, orders, payoutLedger, reports, coupons] = await Promise.all([
      prodRes.json(),
      sellRes.json(),
      ordRes.ok ? ordRes.json() : [],
      payRes.ok ? payRes.json() : [],
      rptRes.ok ? rptRes.json() : [],
      cpnRes.ok ? cpnRes.json() : [],
    ]);

    const rawReports = Array.isArray(reports)
      ? (reports as Array<Record<string, unknown>>)
      : [];
    const cfgRow = rawReports.find((r) => String(r.id ?? "") === "CFG-PLATFORM");
    let parsedPlatformSettings = DEFAULT_PLATFORM_SETTINGS;
    if (cfgRow && typeof cfgRow.notes === "string") {
      try {
        const parsed = JSON.parse(cfgRow.notes) as Partial<typeof DEFAULT_PLATFORM_SETTINGS>;
        parsedPlatformSettings = {
          ...DEFAULT_PLATFORM_SETTINGS,
          ...parsed,
          codRules: {
            ...DEFAULT_COD_RULES,
            ...(parsed.codRules ?? {}),
          },
        };
      } catch {
        // fallback to defaults
      }
    }

    return NextResponse.json({
      cloudEnabled: true,
      tablesReady: true,
      data: {
        products: (products as Array<Record<string, unknown>>).map((p) => {
          const rawSpecs = ((p.specs ?? {}) as Record<string, string>);
          const deliveryType = rawSpecs._deliveryType === "free" ? "free" : "standard";
          const cleanSpecs = { ...rawSpecs };
          delete cleanSpecs._deliveryType;
          return {
            id: p.id,
            slug: p.slug,
            sellerId: p.seller_id,
            title: p.title,
            brand: p.brand,
            categorySlug: p.category_slug,
            subcategory: p.subcategory,
            description: p.description,
            highlights: p.highlights ?? [],
            specs: cleanSpecs,
            deliveryType,
            images: p.images ?? [],
            variants: p.variants ?? [],
            rating: Number(p.rating ?? 4.5),
            reviewCount: Number(p.review_count ?? 0),
            reviews: p.reviews ?? [],
            tags: p.tags ?? [],
            quickDelivery: Boolean(p.quick_delivery),
            isActive: Boolean(p.is_active),
            createdAt: String(p.created_at ?? ""),
          };
        }),
        sellers: (sellers as Array<Record<string, unknown>>).map((s) =>
          mapDbSellerToClient(s)
        ),
        orders: (orders as Array<Record<string, unknown>>).map((o) => {
          const cid = String(o.customer_id ?? "");
          const addr = (o.address ?? {}) as Record<string, unknown>;
          const inferredEmail =
            typeof addr._customerEmail === "string"
              ? addr._customerEmail
              : cid.startsWith("user:")
                ? cid.slice(5)
                : "";
          return {
            id: o.id,
            customerId: o.customer_id,
            customerUserId: cid,
            customerEmail: inferredEmail || undefined,
            customerName: o.customer_name,
          customerPhone: o.customer_phone,
          address: o.address,
          items: o.items ?? [],
          subtotal: Number(o.subtotal),
          productDiscount: Number(o.product_discount ?? 0),
          couponCode: o.coupon_code ?? undefined,
          couponDiscount: Number(o.coupon_discount ?? 0),
          deliveryFee: Number(o.delivery_fee ?? 0),
          total: Number(o.total),
          paymentMethod: o.payment_method,
          paymentStatus: o.payment_status,
          status: o.status,
          etaText: o.eta_text,
          deliverySlot: o.delivery_slot,
          timeline: o.timeline ?? [],
          createdAt: String(o.created_at ?? ""),
          sellerId: typeof addr._sellerId === "string" ? addr._sellerId : undefined,
          courierName: typeof addr._courierName === "string" ? addr._courierName : undefined,
          trackingId: typeof addr._trackingId === "string" ? addr._trackingId : undefined,
          trackingUrl: typeof addr._trackingUrl === "string" ? addr._trackingUrl : undefined,
          deliveryReason:
            typeof addr._deliveryReason === "string"
              ? (addr._deliveryReason as import("@/lib/deliveryFee").DeliveryReason)
              : undefined,
          referralSource:
            typeof addr._referralSource === "string"
              ? addr._referralSource
              : undefined,
          gatewayOrderId:
            typeof addr._gatewayOrderId === "string"
              ? addr._gatewayOrderId
              : undefined,
          gatewayPaymentId:
            typeof addr._gatewayPaymentId === "string"
              ? addr._gatewayPaymentId
              : undefined,
          emailNotifiedAt:
            typeof addr._emailNotifiedAt === "string"
              ? addr._emailNotifiedAt
              : undefined,
          emailError:
            typeof addr._emailError === "string" ? addr._emailError : undefined,
          };
        }),
        payoutLedger: (payoutLedger as Array<Record<string, unknown>>).map((p) => ({
          id: p.id,
          orderId: p.order_id,
          sellerId: p.seller_id,
          sellerName: p.seller_name,
          grossAmount: Number(p.gross_amount),
          commissionPct: Number(p.commission_pct),
          platformCommission: Number(p.platform_commission),
          deliveryFee: Number(p.delivery_fee ?? 0),
          netSellerPayout: Number(p.net_seller_payout),
          status: p.status,
          transactionRef: p.transaction_ref ?? undefined,
          settledAt: p.settled_at ?? undefined,
          createdAt: String(p.created_at ?? ""),
        })),
        reports: rawReports
          .filter((r) => {
            const rid = String(r.id ?? "");
            return (
              !rid.startsWith("CMP-") &&
              !rid.startsWith("CFG-") &&
              !rid.startsWith("USR-") &&
              !rid.startsWith("NTF-") &&
              !rid.startsWith("VID-") &&
              !rid.startsWith("FLS-") &&
              !rid.startsWith("QNA-") &&
              !rid.startsWith("PSH-") &&
              !rid.startsWith("BST-")
            );
          })
          .map((r) => ({
          id: r.id,
          productId: r.product_id,
          productTitle: r.product_title,
          sellerId: r.seller_id,
          sellerName: r.seller_name,
          reason: r.reason,
          notes: r.notes,
          reporterName: r.reporter_name,
          status: r.status,
          resolutionNote: r.resolution_note ?? undefined,
          createdAt: String(r.created_at ?? ""),
        })),
        coupons: (coupons as Array<Record<string, unknown>>).map((c) =>
          mapDbCouponToClient(c)
        ),
        platformSettings: parsedPlatformSettings,
      },
    });
  } catch {
    return NextResponse.json({ cloudEnabled: true, tablesReady: false });
  }
}

export async function POST(req: NextRequest) {
  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json({ ok: false, cloudEnabled: false });
  }

  try {
    const snap = (await req.json()) as StoreSnapshot;

    const upsert = async (table: string, rows: unknown[]) => {
      if (rows.length === 0) return;
      const r = await sbFetch(env.url, env.serviceKey, table, {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify(rows),
      });
      if (!r.ok) {
        const msg = await r.text();
        throw new Error(`${table}: ${msg}`);
      }
    };

    // 1. Parent tables first (foreign key order)
    await Promise.all([
      upsert(
        "categories",
        snap.categories.map((c) => ({
          id: c.id,
          slug: c.slug,
          name: c.name,
          short_name: c.shortName,
          icon: c.icon,
          color: c.color,
          subcategories: c.subcategories,
          quick_delivery_eligible: c.quickDeliveryEligible,
        }))
      ),
      upsert(
        "sellers",
        snap.sellers.map((s) => ({
          id: s.id,
          store_name: s.storeName,
          owner_name: s.ownerName,
          phone: s.phone,
          email: s.email,
          district: s.district,
          pincode: s.pincode,
          primary_category: s.primaryCategory,
          status: s.status,
          is_official_verified: s.isOfficialVerified,
          registration_fee_paid: s.registrationFeePaid,
          registration_fee_amount: s.registrationFeeAmount,
          fee_payment_method: s.feePaymentMethod ?? null,
          fee_transaction_ref: s.feeTransactionRef ?? null,
          fee_paid_at: s.feePaidAt ?? null,
          block_reason: s.blockReason ?? null,
          warnings: encodeSellerWarnings(s.warnings, s),
          custom_commission_pct: s.customCommissionPct ?? null,
          rating: s.rating,
          fulfillment_rate: s.fulfillmentRate,
          joined_at: s.joinedAt,
        }))
      ),
    ]);

    // 2. Child tables after categories & sellers exist
    await Promise.all([
      upsert(
        "products",
        snap.products.map((p) => ({
          id: p.id,
          slug: p.slug,
          seller_id: p.sellerId,
          title: p.title,
          brand: p.brand,
          category_slug: p.categorySlug,
          subcategory: p.subcategory,
          description: p.description,
          highlights: p.highlights,
          specs:
            p.deliveryType === "free"
              ? { ...p.specs, _deliveryType: "free" }
              : p.specs,
          images: p.images,
          variants: p.variants,
          rating: p.rating,
          review_count: p.reviewCount,
          reviews: p.reviews,
          tags: p.tags,
          quick_delivery: p.quickDelivery,
          is_active: p.isActive,
        }))
      ),
      upsert(
        "orders",
        snap.orders.map((o) => ({
          id: o.id,
          customer_id: o.customerUserId || o.customerId,
          customer_name: o.customerName,
          customer_phone: o.customerPhone,
          address: {
            ...o.address,
            ...(o.customerEmail ? { _customerEmail: o.customerEmail } : {}),
            ...(o.deliveryReason ? { _deliveryReason: o.deliveryReason } : {}),
            ...(o.referralSource ? { _referralSource: o.referralSource } : {}),
          },
          items: o.items,
          subtotal: o.subtotal,
          product_discount: o.productDiscount,
          coupon_code: o.couponCode ?? null,
          coupon_discount: o.couponDiscount,
          delivery_fee: o.deliveryFee,
          total: o.total,
          payment_method: o.paymentMethod,
          payment_status: o.paymentStatus,
          status: o.status,
          eta_text: o.etaText,
          delivery_slot: o.deliverySlot,
          timeline: o.timeline,
        }))
      ),
    ]);

    // 3. Ledger & reports referencing orders/products
    await Promise.all([
      upsert(
        "payout_ledger",
        snap.payoutLedger.map((p) => ({
          id: p.id,
          order_id: p.orderId,
          seller_id: p.sellerId,
          seller_name: p.sellerName,
          gross_amount: p.grossAmount,
          commission_pct: p.commissionPct,
          platform_commission: p.platformCommission,
          delivery_fee: p.deliveryFee,
          net_seller_payout: p.netSellerPayout,
          status: p.status,
          transaction_ref: p.transactionRef ?? null,
          settled_at: p.settledAt ?? null,
        }))
      ),
      upsert(
        "product_reports",
        snap.reports.map((r) => ({
          id: r.id,
          product_id: r.productId,
          product_title: r.productTitle,
          seller_id: r.sellerId,
          seller_name: r.sellerName,
          reason: r.reason,
          notes: r.notes,
          reporter_name: r.reporterName,
          status: r.status,
          resolution_note: r.resolutionNote ?? null,
        }))
      ),
    ]);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Sync failed" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json({ ok: true, cloudEnabled: false });
  }

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type");
  const id = searchParams.get("id");

  try {
    if (type === "product" && id) {
      await sbFetch(
        env.url,
        env.serviceKey,
        `product_reports?product_id=eq.${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      const res = await sbFetch(
        env.url,
        env.serviceKey,
        `products?id=eq.${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const msg = await res.text();
        return NextResponse.json({ ok: false, error: msg }, { status: 500 });
      }
      return NextResponse.json({ ok: true, deletedId: id });
    }

    if (type === "all_products") {
      if (!isOwnerRequest(req)) {
        return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
      }
      await sbFetch(env.url, env.serviceKey, "product_reports?id=neq.__none__", {
        method: "DELETE",
      });
      await sbFetch(env.url, env.serviceKey, "products?id=neq.__none__", {
        method: "DELETE",
      });
      return NextResponse.json({ ok: true });
    }

    if (type === "all_orders") {
      if (!isOwnerRequest(req)) {
        return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
      }
      await sbFetch(env.url, env.serviceKey, "payout_ledger?id=neq.__none__", {
        method: "DELETE",
      });
      await sbFetch(env.url, env.serviceKey, "orders?id=neq.__none__", {
        method: "DELETE",
      });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ ok: false, error: "Invalid delete type" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Delete failed" },
      { status: 500 }
    );
  }
}
