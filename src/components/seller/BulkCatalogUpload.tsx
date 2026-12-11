"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Percent,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { formatPrice } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";
import { buildProductGallery } from "@/data/productImages";
import { CategorySlug, Product, Seller } from "@/types/store";

interface ParsedRow {
  rowId: string;
  title: string;
  categorySlug: CategorySlug;
  mrp: number;
  sellingPrice: number;
  stock: number;
  variant: string;
  description: string;
  imageUrl: string;
}

const VALID_CATEGORIES: CategorySlug[] = [
  "groceries",
  "electronics",
  "fashion",
  "books",
  "home-kitchen",
  "personal-care",
  "snacks-drinks",
  "sports-toys",
];

function normalizeCategory(raw: string, fallback: CategorySlug): CategorySlug {
  const clean = raw.trim().toLowerCase() as CategorySlug;
  return VALID_CATEGORIES.includes(clean) ? clean : fallback;
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function BulkCatalogUpload({
  seller,
  onPublished,
}: {
  seller: Seller;
  onPublished: (count: number) => void;
}) {
  const { getEffectiveCommissionPct, upsertProductsBulk } = useStore();
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [bulkDiscountPct, setBulkDiscountPct] = useState("15");
  const [publishNotice, setPublishNotice] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleLoadSampleRows = () => {
    setParseErrors([]);
    setPublishNotice(null);
    setRows([
      {
        rowId: `sample-${Date.now()}-1`,
        title: "Kashmiri Saffron Kahwa Mix",
        categorySlug: "snacks-drinks",
        mrp: 350,
        sellingPrice: 299,
        stock: 40,
        variant: "200 g Pack",
        description: "Authentic saffron green tea blend with almonds & cardamom.",
        imageUrl: "",
      },
      {
        rowId: `sample-${Date.now()}-2`,
        title: "Organic Walnut Kernels",
        categorySlug: "groceries",
        mrp: 650,
        sellingPrice: 549,
        stock: 25,
        variant: "500 g Vacuum Pack",
        description: "Fresh hand-cracked Kashmir walnut halves.",
        imageUrl: "",
      },
      {
        rowId: `sample-${Date.now()}-3`,
        title: "USB-C 30W Mini Fast Charger",
        categorySlug: "electronics",
        mrp: 999,
        sellingPrice: 699,
        stock: 30,
        variant: "30W White",
        description: "Compact PD fast charger for phones and earbuds.",
        imageUrl: "",
      },
    ]);
  };

  const handleDownloadTemplate = () => {
    const header =
      "title,category,mrp,selling_price,stock,variant,description,image_url";
    const sampleRows = [
      `"Kashmiri Saffron Kahwa Mix",snacks-drinks,350,299,40,"200 g Pack","Authentic saffron green tea blend with almonds & cardamom.",""`,
      `"Organic Walnut Kernels",groceries,650,549,25,"500 g Vacuum Pack","Fresh hand-cracked Kashmir walnut halves.",""`,
      `"USB-C 30W Mini Fast Charger",electronics,999,699,30,"30W White","Compact PD fast charger for phones and earbuds.",""`,
    ];
    const csv = [header, ...sampleRows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "omnimart_catalog_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const processFile = async (file: File) => {
    setParseErrors([]);
    setPublishNotice(null);
    const text = await file.text();
    const errors: string[] = [];
    const parsed: ParsedRow[] = [];

    if (file.name.toLowerCase().endsWith(".json")) {
      try {
        const json = JSON.parse(text) as Array<Record<string, unknown>>;
        if (!Array.isArray(json)) {
          setParseErrors(["JSON file must contain an array of product objects."]);
          return;
        }
        json.forEach((item, idx) => {
          const title = String(item.title ?? "").trim();
          const mrp = Number(item.mrp) || 0;
          const sellingPrice = Number(item.selling_price ?? item.sellingPrice) || 0;
          if (!title) {
            errors.push(`Item #${idx + 1}: Missing required "title".`);
            return;
          }
          if (mrp <= 0 || sellingPrice <= 0) {
            errors.push(`Item #${idx + 1} (${title}): MRP and selling_price must be > 0.`);
            return;
          }
          parsed.push({
            rowId: `row-${Date.now()}-${idx}`,
            title,
            categorySlug: normalizeCategory(
              String(item.category ?? ""),
              seller.primaryCategory
            ),
            mrp,
            sellingPrice: Math.min(sellingPrice, mrp),
            stock: Math.max(0, Number(item.stock) || 10),
            variant: String(item.variant ?? "Standard").trim() || "Standard",
            description:
              String(item.description ?? "").trim() ||
              `${title} sold by ${seller.storeName}`,
            imageUrl: String(item.image_url ?? item.imageUrl ?? "").trim(),
          });
        });
      } catch {
        setParseErrors(["Invalid JSON format. Please check file syntax."]);
        return;
      }
    } else {
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length < 2) {
        setParseErrors([
          "CSV must include a header row and at least one product row.",
        ]);
        return;
      }
      const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
      const idxOf = (name: string) => headers.indexOf(name);
      const titleIdx = idxOf("title");
      const mrpIdx = idxOf("mrp");
      const priceIdx = idxOf("selling_price");

      if (titleIdx === -1 || mrpIdx === -1 || priceIdx === -1) {
        setParseErrors([
          "Missing required CSV columns: title, mrp, selling_price.",
        ]);
        return;
      }

      for (let i = 1; i < lines.length; i++) {
        const cols = parseCsvLine(lines[i]);
        const title = (cols[titleIdx] ?? "").trim();
        const mrp = Number(cols[mrpIdx]) || 0;
        const sellingPrice = Number(cols[priceIdx]) || 0;

        if (!title) {
          errors.push(`Row ${i + 1}: Missing product title.`);
          continue;
        }
        if (mrp <= 0 || sellingPrice <= 0) {
          errors.push(
            `Row ${i + 1} (${title}): MRP and selling_price must be greater than 0.`
          );
          continue;
        }

        const catRaw = cols[idxOf("category")] ?? "";
        const stockRaw = Number(cols[idxOf("stock")]);
        const variantRaw = (cols[idxOf("variant")] ?? "").trim();
        const descRaw = (cols[idxOf("description")] ?? "").trim();
        const imgRaw = (cols[idxOf("image_url")] ?? "").trim();

        parsed.push({
          rowId: `row-${Date.now()}-${i}`,
          title,
          categorySlug: normalizeCategory(catRaw, seller.primaryCategory),
          mrp,
          sellingPrice,
          stock: Number.isFinite(stockRaw) && stockRaw >= 0 ? stockRaw : 20,
          variant: variantRaw || "Standard",
          description: descRaw || `${title} sold by ${seller.storeName}`,
          imageUrl: imgRaw,
        });
      }
    }

    setParseErrors(errors);
    setRows(parsed);
  };

  const handleApplyBulkDiscount = () => {
    const disc = Math.max(0, Math.min(90, Number(bulkDiscountPct) || 0));
    setRows((prev) =>
      prev.map((r) => ({
        ...r,
        sellingPrice: Math.max(1, Math.round(r.mrp * (1 - disc / 100))),
      }))
    );
  };

  const invalidRowsCount = rows.filter(
    (r) => r.sellingPrice <= 0 || r.sellingPrice > r.mrp || r.mrp <= 0
  ).length;

  const handlePublish = () => {
    if (rows.length === 0 || invalidRowsCount > 0) return;

    const newProducts: Product[] = rows.map((r, idx) => {
      const cleanSlug = `${r.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "")}-${Date.now().toString().slice(-4)}-${idx}`;

      const images = r.imageUrl
        ? [r.imageUrl]
        : buildProductGallery({
            title: r.title,
            subtitle: seller.storeName,
            bg1: "#ECFDF5",
            bg2: "#D1FAE5",
            accent: "#0C831F",
            emoji: "📦",
          });

      return {
        id: `prod-bulk-${Date.now()}-${idx}`,
        slug: cleanSlug,
        sellerId: seller.id,
        title: r.title,
        brand: seller.storeName,
        categorySlug: r.categorySlug,
        subcategory: "Seller Upload",
        description: r.description,
        highlights: ["Seller direct dispatch", "Quality verified"],
        specs: { Seller: seller.storeName },
        images,
        variants: [
          {
            id: `v-bulk-${Date.now()}-${idx}`,
            label: r.variant,
            price: r.sellingPrice,
            mrp: r.mrp,
            stock: r.stock,
          },
        ],
        rating: 4.6,
        reviewCount: 1,
        reviews: [],
        tags: ["trending"],
        quickDelivery: true,
        isActive: true,
        createdAt: new Date().toISOString().slice(0, 10),
      };
    });

    upsertProductsBulk(newProducts);
    const count = newProducts.length;
    setRows([]);
    setPublishNotice(
      `Published ${count} product${count > 1 ? "s" : ""} to your live inventory & storefront!`
    );
    onPublished(count);
  };

  return (
    <div className="space-y-4">
      {/* Header + Template Download */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4">
        <div>
          <h2 className="text-sm font-extrabold text-[#111827]">
            Bulk Catalog Upload &amp; Interactive Price Selection
          </h2>
          <p className="text-xs text-[#6B7280]">
            Upload a CSV or JSON catalog, adjust MRP &amp; Selling Prices, preview your 5% fee / 95% net payout, and publish.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleLoadSampleRows}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#0C831F] bg-[#ECFDF5] px-4 py-2 text-xs font-extrabold text-[#0C831F] hover:bg-[#D1FAE5]"
          >
            <FileSpreadsheet className="h-4 w-4" /> Load 3 Sample Rows
          </button>
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#2874F0] bg-[#EFF6FF] px-4 py-2 text-xs font-extrabold text-[#2874F0] hover:bg-[#DBEAFE]"
          >
            <Download className="h-4 w-4" /> Download CSV Template
          </button>
        </div>
      </div>

      {/* Dropzone */}
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file) void processFile(file);
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition ${
          isDragging
            ? "border-[#0C831F] bg-[#ECFDF5]"
            : "border-[#CBD5E1] bg-white hover:border-[#0C831F]"
        }`}
      >
        <UploadCloud className="h-9 w-9 text-[#2874F0]" />
        <p className="mt-2 text-sm font-extrabold text-[#111827]">
          Drop your CSV or JSON catalog file here, or click to browse
        </p>
        <p className="mt-1 text-xs text-[#6B7280]">
          Columns: <code>title, category, mrp, selling_price, stock, variant, description, image_url</code>
        </p>
        <input
          type="file"
          accept=".csv,.json,text/csv,application/json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void processFile(file);
            e.target.value = "";
          }}
        />
      </label>

      {parseErrors.length > 0 && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800 space-y-1">
          <p className="flex items-center gap-1.5 font-extrabold">
            <AlertCircle className="h-4 w-4" /> Validation Issues Found:
          </p>
          {parseErrors.map((err, i) => (
            <p key={i}>• {err}</p>
          ))}
        </div>
      )}

      {publishNotice && (
        <div className="flex items-center gap-2 rounded-2xl border border-[#0C831F]/30 bg-[#ECFDF5] p-4 text-xs font-extrabold text-[#0C831F]">
          <CheckCircle2 className="h-4 w-4" />
          <span>{publishNotice}</span>
        </div>
      )}

      {/* Interactive Price-Selection Preview Table */}
      {rows.length > 0 && (
        <div className="space-y-3 rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-3">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4 text-[#0C831F]" />
              <span className="text-sm font-extrabold text-[#111827]">
                Preview &amp; Price Selection ({rows.length} items)
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-[#6B7280]">Bulk Tool:</span>
              <div className="flex items-center gap-1 rounded-xl border border-[#E5E7EB] bg-[#F4F6F8] px-2 py-1">
                <span>Apply</span>
                <input
                  type="number"
                  min={0}
                  max={90}
                  value={bulkDiscountPct}
                  onChange={(e) => setBulkDiscountPct(e.target.value)}
                  className="h-7 w-14 rounded-lg border border-[#E5E7EB] bg-white px-2 text-center font-bold"
                />
                <Percent className="h-3 w-3 text-[#6B7280]" />
                <span>off MRP</span>
                <button
                  type="button"
                  onClick={handleApplyBulkDiscount}
                  className="ml-1 rounded-lg bg-[#111827] px-2.5 py-1 text-[11px] font-bold text-white"
                >
                  Apply
                </button>
              </div>

              <button
                type="button"
                disabled={invalidRowsCount > 0}
                onClick={handlePublish}
                className="rounded-xl bg-[#0C831F] px-4 py-2 font-extrabold text-white hover:bg-[#096A19] disabled:opacity-50"
              >
                Publish Catalog ({rows.length})
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E5E7EB] bg-[#F4F6F8] text-[#6B7280]">
                <tr>
                  <th className="p-2.5">Product &amp; Category</th>
                  <th className="p-2.5">MRP (₹)</th>
                  <th className="p-2.5">Selling Price (₹)</th>
                  <th className="p-2.5">Stock</th>
                  <th className="p-2.5">Platform Fee</th>
                  <th className="p-2.5">Your Net Payout</th>
                  <th className="p-2.5 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {rows.map((r) => {
                  const pct = getEffectiveCommissionPct(seller.id, r.categorySlug);
                  const fee = Math.round((r.sellingPrice * pct) / 100);
                  const net = Math.max(0, r.sellingPrice - fee);
                  const badPrice = r.sellingPrice <= 0 || r.sellingPrice > r.mrp;
                  return (
                    <tr key={r.rowId} className={badPrice ? "bg-red-50/60" : ""}>
                      <td className="p-2.5">
                        <p className="font-bold text-[#111827]">{r.title}</p>
                        <p className="text-[11px] capitalize text-[#6B7280]">
                          {r.categorySlug} • {r.variant}
                        </p>
                      </td>
                      <td className="p-2.5">
                        <input
                          type="number"
                          min={1}
                          value={r.mrp}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 0;
                            setRows((prev) =>
                              prev.map((x) =>
                                x.rowId === r.rowId ? { ...x, mrp: val } : x
                              )
                            );
                          }}
                          className="h-8 w-20 rounded-lg border border-[#E5E7EB] px-2 font-semibold"
                        />
                      </td>
                      <td className="p-2.5">
                        <input
                          type="number"
                          min={1}
                          value={r.sellingPrice}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 0;
                            setRows((prev) =>
                              prev.map((x) =>
                                x.rowId === r.rowId
                                  ? { ...x, sellingPrice: val }
                                  : x
                              )
                            );
                          }}
                          className={`h-8 w-24 rounded-lg border px-2 font-extrabold ${
                            badPrice ? "border-red-500 text-red-600" : "border-[#E5E7EB]"
                          }`}
                        />
                        {badPrice && (
                          <p className="text-[10px] font-bold text-red-600">
                            Must be 1..{r.mrp}
                          </p>
                        )}
                      </td>
                      <td className="p-2.5">
                        <input
                          type="number"
                          min={0}
                          value={r.stock}
                          onChange={(e) => {
                            const val = Math.max(0, Number(e.target.value) || 0);
                            setRows((prev) =>
                              prev.map((x) =>
                                x.rowId === r.rowId ? { ...x, stock: val } : x
                              )
                            );
                          }}
                          className="h-8 w-16 rounded-lg border border-[#E5E7EB] px-2"
                        />
                      </td>
                      <td className="p-2.5 font-semibold text-[#2874F0]">
                        −{formatPrice(fee)} ({pct}%)
                      </td>
                      <td className="p-2.5 font-extrabold text-[#0C831F]">
                        {formatPrice(net)}
                      </td>
                      <td className="p-2.5 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setRows((prev) =>
                              prev.filter((x) => x.rowId !== r.rowId)
                            )
                          }
                          aria-label={`Remove ${r.title}`}
                          className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
