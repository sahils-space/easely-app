import { FlashSaleItem } from "@/types/store";

export function isFlashSaleActiveNow(
  sale: FlashSaleItem,
  nowMs = Date.now()
): boolean {
  if (!sale.isActive) return false;
  const start = new Date(sale.startTime).getTime();
  const end = new Date(sale.endTime).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return false;
  if (nowMs < start || nowMs > end) return false;
  if (
    typeof sale.maxQuantity === "number" &&
    sale.maxQuantity > 0 &&
    sale.soldCount >= sale.maxQuantity
  ) {
    return false;
  }
  return true;
}

export function getActiveFlashSaleForProduct(
  productId: string,
  flashSales: FlashSaleItem[],
  nowMs = Date.now()
): FlashSaleItem | null {
  return (
    flashSales.find(
      (s) => s.productId === productId && isFlashSaleActiveNow(s, nowMs)
    ) ?? null
  );
}

export function mapRowToFlashSale(
  row: Record<string, unknown>
): FlashSaleItem | null {
  const id = String(row.id ?? "");
  if (!id.startsWith("FLS-")) return null;
  try {
    const parsed = JSON.parse(String(row.notes ?? "{}")) as Partial<FlashSaleItem>;
    if (!parsed.productId) return null;
    return {
      id,
      productId: String(parsed.productId),
      flashPrice: Math.max(1, Number(parsed.flashPrice ?? 0)),
      startTime: String(parsed.startTime ?? ""),
      endTime: String(parsed.endTime ?? ""),
      maxQuantity:
        typeof parsed.maxQuantity === "number" ? parsed.maxQuantity : null,
      soldCount: Number(parsed.soldCount ?? 0),
      isActive: parsed.isActive !== false,
      createdAt: String(parsed.createdAt ?? row.created_at ?? ""),
    };
  } catch {
    return null;
  }
}

export function buildFlashSaleDbRow(sale: FlashSaleItem) {
  return {
    id: sale.id,
    product_id: null,
    product_title: `Flash Sale (${sale.productId})`,
    seller_id: null,
    seller_name: "Easely",
    reason: "Wrong Price",
    notes: JSON.stringify(sale),
    reporter_name: "FlashSale",
    status: sale.isActive ? "Actioned" : "Dismissed",
    resolution_note: null,
    created_at: sale.createdAt,
  };
}
