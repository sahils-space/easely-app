"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  ImagePlus,
  Layers,
  Percent,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Truck,
  UploadCloud,
  X,
} from "lucide-react";
import { appConfig, formatPrice } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";
import { resizeImageToDataUrl } from "@/lib/imageUpload";
import { CategorySlug, Product, Seller } from "@/types/store";

interface ParsedRow {
  rowId: string;
  title: string;
  categorySlug: CategorySlug;
  subcategory: string;
  mrp: number;
  sellingPrice: number;
  stock: number;
  variant: string;
  description: string;
  images: string[];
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
  const clean = raw.trim().toLowerCase();
  if (VALID_CATEGORIES.includes(clean as CategorySlug)) {
    return clean as CategorySlug;
  }
  if (clean.includes("grocer")) return "groceries";
  if (clean.includes("snack") || clean.includes("drink")) return "snacks-drinks";
  if (clean.includes("electron")) return "electronics";
  if (clean.includes("fashion")) return "fashion";
  if (clean.includes("book") || clean.includes("study")) return "books";
  if (clean.includes("home") || clean.includes("kitchen")) return "home-kitchen";
  if (clean.includes("personal") || clean.includes("care")) return "personal-care";
  if (clean.includes("sport") || clean.includes("toy")) return "sports-toys";
  return fallback;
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
  const { categories, getEffectiveCommissionPct, upsertProductsBulk } = useStore();
  const [mode, setMode] = useState<"visual" | "csv">("visual");

  // Visual Uploader Form State
  const defaultCatObj = useMemo(
    () => categories.find((c) => c.slug === seller.primaryCategory) ?? categories[0],
    [categories, seller.primaryCategory]
  );

  const [title, setTitle] = useState("");
  const [categorySlug, setCategorySlug] = useState<CategorySlug>(
    defaultCatObj?.slug ?? seller.primaryCategory
  );
  const [subcategory, setSubcategory] = useState(
    defaultCatObj?.subcategories[0] ?? "General"
  );
  const [variant, setVariant] = useState("1 Unit");
  const [description, setDescription] = useState("");
  const [stock, setStock] = useState("25");
  const [mrpInput, setMrpInput] = useState("500");
  const [priceInput, setPriceInput] = useState("400");
  const [images, setImages] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [isImageDragging, setIsImageDragging] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [batchItems, setBatchItems] = useState<ParsedRow[]>([]);

  // CSV / JSON State
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [bulkDiscountPct, setBulkDiscountPct] = useState("15");
  const [publishNotice, setPublishNotice] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const activeCategoryObj = useMemo(
    () => categories.find((c) => c.slug === categorySlug) ?? categories[0],
    [categories, categorySlug]
  );

  const commissionPct = getEffectiveCommissionPct(seller.id, categorySlug);
  const shippingCharge = appConfig.shippingFeePerOrder;

  const numMrp = Math.max(0, Number(mrpInput) || 0);
  const numSelling = Math.max(0, Number(priceInput) || 0);
  const commissionAmt = Math.round((numSelling * commissionPct) / 100);
  const netReceive = numSelling - commissionAmt - shippingCharge;
  const discountPct =
    numMrp > 0 && numSelling > 0 && numMrp >= numSelling
      ? Math.round(((numMrp - numSelling) / numMrp) * 100)
      : 0;
  const minPositivePrice = Math.ceil(shippingCharge / (1 - commissionPct / 100)) + 1;
  const isPriceTooLow = numSelling <= commissionAmt + shippingCharge;
  const isPriceAboveMrp = numMrp > 0 && numSelling > numMrp;

  const handleCategoryChange = (nextSlug: CategorySlug) => {
    setCategorySlug(nextSlug);
    const cat = categories.find((c) => c.slug === nextSlug);
    setSubcategory(cat?.subcategories[0] ?? "General");
  };

  const handleUploadVisualImages = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setFormError(null);
    const remainingSlots = Math.max(0, 5 - images.length);
    if (remainingSlots === 0) {
      setFormError("You can upload up to 5 photos per product.");
      return;
    }
    const nextImages: string[] = [];
    for (const file of Array.from(files).slice(0, remainingSlots)) {
      if (!file.type.startsWith("image/")) continue;
      try {
        const dataUrl = await resizeImageToDataUrl(file);
        nextImages.push(dataUrl);
      } catch {
        // ignore invalid image
      }
    }
    if (nextImages.length > 0) {
      setImages((prev) => [...prev, ...nextImages].slice(0, 5));
    }
  };

  const handleAddImageUrl = () => {
    const clean = imageUrlInput.trim();
    if (!clean) return;
    if (images.length >= 5) {
      setFormError("Maximum 5 photos per product.");
      return;
    }
    setImages((prev) => [...prev, clean]);
    setImageUrlInput("");
  };

  const resetVisualForm = () => {
    setTitle("");
    setVariant("1 Unit");
    setDescription("");
    setStock("25");
    setMrpInput("500");
    setPriceInput("400");
    setImages([]);
    setImageUrlInput("");
    setFormError(null);
  };

  const buildCurrentRow = (): ParsedRow | null => {
    if (!title.trim()) {
      setFormError("Please enter a Product Title.");
      return null;
    }
    if (numMrp <= 0 || numSelling <= 0) {
      setFormError("MRP and Selling Price must be greater than ₹0.");
      return null;
    }
    if (isPriceAboveMrp) {
      setFormError("Selling Price cannot be higher than MRP.");
      return null;
    }
    if (isPriceTooLow) {
      setFormError(
        `Selling price must be above ${formatPrice(minPositivePrice - 1)} so your net payout stays positive after ${formatPrice(shippingCharge)} shipping and ${commissionPct}% fee.`
      );
      return null;
    }
    setFormError(null);
    return {
      rowId: `vis-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: title.trim(),
      categorySlug,
      subcategory: subcategory || activeCategoryObj?.subcategories[0] || "General",
      mrp: numMrp,
      sellingPrice: numSelling,
      stock: Math.max(0, Math.round(Number(stock) || 20)),
      variant: variant.trim() || "1 Unit",
      description:
        description.trim() ||
        `${title.trim()} sold directly by ${seller.storeName}.`,
      images:
        images.length > 0
          ? images
          : ["/images/products/kashmiri-red-apples.jpg"],
    };
  };

  const toProductObjects = (items: ParsedRow[]): Product[] => {
    const stamp = Date.now();
    return items.map((r, idx) => {
      const id = `prod-${stamp}-${idx}`;
      const slug = `${r.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")}-${String(stamp).slice(-4)}-${idx}`;
      return {
        id,
        slug,
        sellerId: seller.id,
        title: r.title,
        brand: seller.storeName,
        categorySlug: r.categorySlug,
        subcategory: r.subcategory || "Seller Catalog",
        description: r.description,
        highlights: [
          `Sold by ${seller.storeName}`,
          "Seller verified inventory",
          "Quality checked before dispatch",
        ],
        specs: {
          Seller: seller.storeName,
          "Pack / Variant": r.variant,
        },
        images:
          r.images.length > 0
            ? r.images
            : ["/images/products/kashmiri-red-apples.jpg"],
        variants: [
          {
            id: `${id}-v1`,
            label: r.variant || "Standard",
            price: r.sellingPrice,
            mrp: Math.max(r.mrp, r.sellingPrice),
            stock: r.stock,
          },
        ],
        rating: 4.5,
        reviewCount: 1,
        reviews: [],
        tags: ["trending"],
        quickDelivery: true,
        isActive: true,
        createdAt: new Date().toISOString().slice(0, 10),
      };
    });
  };

  const handlePublishNow = () => {
    const item = buildCurrentRow();
    if (!item) return;
    const toPublish = [...batchItems, item];
    const products = toProductObjects(toPublish);
    upsertProductsBulk(products);
    setBatchItems([]);
    resetVisualForm();
    setPublishNotice(
      `Published ${products.length} product${products.length > 1 ? "s" : ""} live to ${appConfig.appName}!`
    );
    onPublished(products.length);
  };

  const handleAddToBatch = () => {
    const item = buildCurrentRow();
    if (!item) return;
    setBatchItems((prev) => [...prev, item]);
    setPublishNotice(null);
    resetVisualForm();
  };

  const handlePublishBatchOnly = () => {
    if (batchItems.length === 0) return;
    const products = toProductObjects(batchItems);
    upsertProductsBulk(products);
    setBatchItems([]);
    setPublishNotice(
      `Published ${products.length} batch product${products.length > 1 ? "s" : ""} live to ${appConfig.appName}!`
    );
    onPublished(products.length);
  };

  // --- Bulk CSV / JSON helpers ---
  const handleLoadSampleRows = () => {
    setParseErrors([]);
    setPublishNotice(null);
    setRows([
      {
        rowId: `sample-${Date.now()}-1`,
        title: "Kashmiri Saffron Kahwa Mix",
        categorySlug: "snacks-drinks",
        subcategory: "Tea & Coffee",
        mrp: 350,
        sellingPrice: 299,
        stock: 40,
        variant: "200 g Pack",
        description: "Authentic saffron green tea blend with almonds & cardamom.",
        images: ["/images/products/instant-classic-coffee-jar.jpg"],
      },
      {
        rowId: `sample-${Date.now()}-2`,
        title: "Organic Walnut Kernels",
        categorySlug: "groceries",
        subcategory: "Dry Fruits",
        mrp: 650,
        sellingPrice: 549,
        stock: 25,
        variant: "500 g Vacuum Pack",
        description: "Fresh hand-cracked Kashmir walnut halves.",
        images: ["/images/products/kashmiri-red-apples.jpg"],
      },
      {
        rowId: `sample-${Date.now()}-3`,
        title: "USB-C 30W Mini Fast Charger",
        categorySlug: "electronics",
        subcategory: "Chargers",
        mrp: 999,
        sellingPrice: 699,
        stock: 30,
        variant: "30W White",
        description: "Compact PD fast charger for phones and earbuds.",
        images: ["/images/products/20w-usb-c-fast-charger-cable.jpg"],
      },
    ]);
  };

  const handleDownloadTemplate = () => {
    const header =
      "title,category,mrp,selling_price,stock,variant,description,image_url";
    const sample1 =
      '"Organic Honey 500g",groceries,450,360,30,"500g Jar","Pure raw Kashmir honey",';
    const sample2 =
      '"Wireless Bluetooth Speaker",electronics,1999,1499,15,"Black","10W portable stereo speaker",';
    const csv = `${header}\n${sample1}\n${sample2}\n`;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "easely_catalog_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const parseUploadedFile = async (file: File) => {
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
          const t = String(item.title ?? "").trim();
          const mrp = Number(item.mrp);
          const sp = Number(item.selling_price ?? item.price ?? mrp);
          if (!t || !Number.isFinite(mrp) || mrp <= 0) {
            errors.push(`Row ${idx + 1}: missing valid title or mrp.`);
            return;
          }
          const img = String(item.image_url ?? item.image ?? "").trim();
          parsed.push({
            rowId: `json-${Date.now()}-${idx}`,
            title: t,
            categorySlug: normalizeCategory(
              String(item.category ?? ""),
              seller.primaryCategory
            ),
            subcategory: String(item.subcategory ?? "Seller Catalog").trim(),
            mrp: Math.round(mrp),
            sellingPrice: Math.min(Math.round(mrp), Math.max(1, Math.round(sp))),
            stock: Math.max(0, Math.round(Number(item.stock ?? 20))),
            variant: String(item.variant ?? "Standard").trim() || "Standard",
            description:
              String(item.description ?? "").trim() || `${t} by ${seller.storeName}`,
            images: img ? [img] : [],
          });
        });
      } catch {
        setParseErrors(["Invalid JSON format. Please check syntax."]);
        return;
      }
    } else {
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length < 2) {
        setParseErrors(["CSV must include a header row and at least 1 product row."]);
        return;
      }
      const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
      const col = (name: string, alt?: string) => {
        const idx = headers.indexOf(name);
        if (idx >= 0) return idx;
        return alt ? headers.indexOf(alt) : -1;
      };
      const iTitle = col("title");
      const iCat = col("category");
      const iMrp = col("mrp");
      const iPrice = col("selling_price", "price");
      const iStock = col("stock");
      const iVariant = col("variant");
      const iDesc = col("description");
      const iImg = col("image_url", "image");

      if (iTitle < 0 || iMrp < 0) {
        setParseErrors(["CSV header must include at least 'title' and 'mrp' columns."]);
        return;
      }

      lines.slice(1).forEach((line, idx) => {
        const cells = parseCsvLine(line);
        const t = (cells[iTitle] ?? "").trim();
        const mrp = Number(cells[iMrp]);
        const sp =
          iPrice >= 0 && cells[iPrice]
            ? Number(cells[iPrice])
            : Math.round(mrp * 0.9);
        if (!t || !Number.isFinite(mrp) || mrp <= 0) {
          errors.push(`Line ${idx + 2}: missing valid title or mrp.`);
          return;
        }
        const img = iImg >= 0 ? (cells[iImg] ?? "").trim() : "";
        parsed.push({
          rowId: `csv-${Date.now()}-${idx}`,
          title: t,
          categorySlug: normalizeCategory(
            iCat >= 0 ? cells[iCat] ?? "" : "",
            seller.primaryCategory
          ),
          subcategory: "Seller Catalog",
          mrp: Math.round(mrp),
          sellingPrice: Math.min(Math.round(mrp), Math.max(1, Math.round(sp))),
          stock:
            iStock >= 0 && Number.isFinite(Number(cells[iStock]))
              ? Math.max(0, Math.round(Number(cells[iStock])))
              : 25,
          variant: (iVariant >= 0 ? cells[iVariant] : "") || "Standard",
          description:
            (iDesc >= 0 ? cells[iDesc] : "") || `${t} sold by ${seller.storeName}`,
          images: img ? [img] : [],
        });
      });
    }

    setParseErrors(errors);
    setRows(parsed);
  };

  const applyBulkDiscount = () => {
    const pct = Math.max(0, Math.min(80, Number(bulkDiscountPct) || 0));
    setRows((prev) =>
      prev.map((r) => ({
        ...r,
        sellingPrice: Math.max(1, Math.round(r.mrp * (1 - pct / 100))),
      }))
    );
  };

  const handlePublishCsvCatalog = () => {
    const valid = rows.filter(
      (r) => r.title.trim() && r.sellingPrice > 0 && r.sellingPrice <= r.mrp
    );
    if (valid.length === 0) return;
    const products = toProductObjects(valid);
    upsertProductsBulk(products);
    setRows([]);
    setPublishNotice(
      `Published ${products.length} products live to ${appConfig.appName}!`
    );
    onPublished(products.length);
  };

  return (
    <div className="space-y-4">
      {/* Header Bar with Mode Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4">
        <div>
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[#111827]">
            {mode === "visual" ? (
              <Sparkles className="h-5 w-5 text-[#0C831F]" />
            ) : (
              <FileSpreadsheet className="h-5 w-5 text-[#2874F0]" />
            )}
            {mode === "visual"
              ? "Visual Catalog Uploader"
              : "Bulk CSV / JSON Catalog Upload"}
          </h2>
          <p className="mt-0.5 text-xs text-[#6B7280]">
            {mode === "visual"
              ? `Upload photos, set MRP & Selling Price, and see your instant payout after ${commissionPct}% fee & ${formatPrice(shippingCharge)} shipping.`
              : "Upload CSV or JSON spreadsheets to publish multiple products at once."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setMode(mode === "visual" ? "csv" : "visual")}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-2 text-xs font-extrabold text-[#111827] hover:bg-[#F3F4F6]"
        >
          {mode === "visual" ? (
            <>
              <FileSpreadsheet className="h-4 w-4 text-[#2874F0]" /> Switch to Bulk CSV
            </>
          ) : (
            <>
              <ImagePlus className="h-4 w-4 text-[#0C831F]" /> Switch to Visual Uploader
            </>
          )}
        </button>
      </div>

      {publishNotice && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-bold text-[#0C831F]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {publishNotice}
        </div>
      )}

      {mode === "visual" ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Left 7 cols: Image Uploader + Product Details */}
            <div className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:p-5 lg:col-span-7">
              {/* 1. Product Image Upload */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-xs font-extrabold text-[#111827]">
                    1. Product Photos (1–5 images)
                  </label>
                  <span className="text-[11px] font-semibold text-[#6B7280]">
                    {images.length}/5 uploaded
                  </span>
                </div>

                <label
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsImageDragging(true);
                  }}
                  onDragLeave={() => setIsImageDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsImageDragging(false);
                    void handleUploadVisualImages(e.dataTransfer.files);
                  }}
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 text-center transition ${
                    isImageDragging
                      ? "border-[#0C831F] bg-[#ECFDF5]"
                      : "border-[#D1D5DB] bg-[#F9FAFB] hover:border-[#0C831F]"
                  }`}
                >
                  <ImagePlus className="h-7 w-7 text-[#0C831F]" />
                  <p className="mt-1.5 text-xs font-extrabold text-[#111827]">
                    Click to upload photos from phone or computer
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#6B7280]">
                    Drag & drop JPG, PNG, or WEBP • First photo is the main cover
                  </p>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      void handleUploadVisualImages(e.target.files);
                      e.target.value = "";
                    }}
                  />
                </label>

                {images.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2.5">
                    {images.map((src, idx) => (
                      <div
                        key={`${idx}-${src.slice(0, 24)}`}
                        className={`relative h-16 w-16 overflow-hidden rounded-xl border-2 bg-white ${
                          idx === 0 ? "border-[#0C831F]" : "border-[#E5E7EB]"
                        }`}
                      >
                        <img
                          src={src}
                          alt={`Preview ${idx + 1}`}
                          className="h-full w-full object-contain p-1"
                        />
                        {idx === 0 ? (
                          <span className="absolute bottom-0 left-0 right-0 bg-[#0C831F] py-0.5 text-center text-[9px] font-extrabold text-white">
                            Primary
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setImages((prev) => [
                                src,
                                ...prev.filter((_, i) => i !== idx),
                              ])
                            }
                            className="absolute bottom-0 left-0 right-0 bg-black/60 py-0.5 text-center text-[9px] font-bold text-white"
                          >
                            Set Cover
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setImages((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label="Remove image"
                          className="absolute right-0.5 top-0.5 rounded-full bg-black/65 p-0.5 text-white"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-2.5 flex gap-2">
                  <input
                    type="url"
                    placeholder="Or paste optional image URL (https://...)"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    className="h-9 flex-1 rounded-xl border border-[#E5E7EB] px-3 text-xs font-medium"
                  />
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    className="h-9 rounded-xl border border-[#E5E7EB] px-3 text-xs font-bold text-[#111827] hover:bg-[#F4F6F8]"
                  >
                    Add URL
                  </button>
                </div>
              </div>

              {/* 2. Product Details */}
              <div className="space-y-3 border-t border-[#E5E7EB] pt-4 text-xs">
                <p className="font-extrabold text-[#111827]">
                  2. Product Details
                </p>

                <div>
                  <label className="mb-1 block font-bold text-[#6B7280]">
                    Product Title / Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Pure Kashmiri Honey (500g Jar)"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-medium outline-none focus:border-[#0C831F]"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-bold text-[#6B7280]">
                      Category *
                    </label>
                    <select
                      value={categorySlug}
                      onChange={(e) =>
                        handleCategoryChange(e.target.value as CategorySlug)
                      }
                      className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 font-medium"
                    >
                      {categories.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block font-bold text-[#6B7280]">
                      Subcategory *
                    </label>
                    <select
                      value={subcategory}
                      onChange={(e) => setSubcategory(e.target.value)}
                      className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 font-medium"
                    >
                      {(activeCategoryObj?.subcategories ?? ["General"]).map(
                        (sub) => (
                          <option key={sub} value={sub}>
                            {sub}
                          </option>
                        )
                      )}
                      <option value="Seller Catalog">Seller Catalog</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block font-bold text-[#6B7280]">
                      Variant / Pack Size
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 500g, 1 kg, Free Size"
                      value={variant}
                      onChange={(e) => setVariant(e.target.value)}
                      className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-medium"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-bold text-[#6B7280]">
                      Stock Quantity
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={stock}
                      onChange={(e) => setStock(e.target.value)}
                      className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-bold text-[#6B7280]">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Key features, material, weight, expiry or warranty details..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full rounded-xl border border-[#E5E7EB] p-3 font-medium outline-none focus:border-[#0C831F]"
                  />
                </div>
              </div>
            </div>

            {/* Right 5 cols: Pricing + Live Automatic Settlement Calculator */}
            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:p-5 text-xs space-y-4">
                <div className="flex items-center justify-between">
                  <p className="font-extrabold text-[#111827]">
                    3. Pricing &amp; Discount
                  </p>
                  {discountPct > 0 && (
                    <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-extrabold text-[#0C831F]">
                      {discountPct}% OFF
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block font-bold text-[#6B7280]">
                      MRP (₹) *
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={mrpInput}
                      onChange={(e) => setMrpInput(e.target.value)}
                      className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm font-extrabold text-[#111827] outline-none focus:border-[#0C831F]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-[#6B7280]">
                      Your Selling Price (₹) *
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={priceInput}
                      onChange={(e) => setPriceInput(e.target.value)}
                      className="h-10 w-full rounded-xl border border-[#0C831F] bg-[#F0FDF4]/40 px-3 text-sm font-extrabold text-[#0C831F] outline-none"
                    />
                  </div>
                </div>

                {/* Live Flipkart / Meesho-Style Automatic Payout Calculator */}
                <div className="rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#111827]">
                      Your Earnings Breakdown
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-[#2874F0]">
                      <ShieldCheck className="h-3 w-3" /> Auto Settlement
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-[#374151]">
                    <span>Selling Price</span>
                    <span className="font-bold text-[#111827]">
                      {formatPrice(numSelling)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-[#2874F0]">
                    <span>Platform Commission ({commissionPct}%)</span>
                    <span className="font-bold">− {formatPrice(commissionAmt)}</span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-[#6B7280]">
                    <span className="inline-flex items-center gap-1">
                      <Truck className="h-3.5 w-3.5" /> Shipping Charge (Flat)
                    </span>
                    <span className="font-bold">− {formatPrice(shippingCharge)}</span>
                  </div>

                  <div className="border-t border-dashed border-[#D1D5DB] pt-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-[#111827]">
                        Net Amount You Will Receive
                      </span>
                      <span
                        className={`text-lg font-extrabold ${
                          netReceive > 0 ? "text-[#0C831F]" : "text-red-600"
                        }`}
                      >
                        {netReceive < 0
                          ? `−${formatPrice(Math.abs(netReceive))}`
                          : formatPrice(netReceive)}
                      </span>
                    </div>
                  </div>
                </div>

                {isPriceTooLow && (
                  <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-700">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      Selling price must be above {formatPrice(minPositivePrice - 1)} so
                      your net payout stays positive after {formatPrice(shippingCharge)}{" "}
                      shipping and {commissionPct}% fee.
                    </span>
                  </div>
                )}

                {isPriceAboveMrp && (
                  <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-700">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>Selling Price cannot exceed MRP.</span>
                  </div>
                )}

                {formError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-700">
                    {formError}
                  </div>
                )}

                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    disabled={isPriceTooLow || isPriceAboveMrp}
                    onClick={handlePublishNow}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0C831F] px-4 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#096A19] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <UploadCloud className="h-4 w-4" />
                    {batchItems.length > 0
                      ? `Publish Product + Batch (${batchItems.length + 1} Items)`
                      : "Publish Product Now"}
                  </button>

                  <button
                    type="button"
                    disabled={isPriceTooLow || isPriceAboveMrp}
                    onClick={handleAddToBatch}
                    className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white px-4 text-xs font-extrabold text-[#111827] hover:bg-[#F9FAFB] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Plus className="h-4 w-4 text-[#2874F0]" />+ Add Another Product to
                    Batch
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Multi-Product Batch Queue */}
          {batchItems.length > 0 && (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#111827]">
                  <Layers className="h-4 w-4 text-[#2874F0]" /> Queued Batch Products (
                  {batchItems.length})
                </h3>
                <button
                  type="button"
                  onClick={handlePublishBatchOnly}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0C831F] px-4 text-xs font-extrabold text-white hover:bg-[#096A19]"
                >
                  Publish Batch ({batchItems.length} Products)
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {batchItems.map((item) => {
                  const pct = getEffectiveCommissionPct(seller.id, item.categorySlug);
                  const comm = Math.round((item.sellingPrice * pct) / 100);
                  const net = item.sellingPrice - comm - shippingCharge;
                  return (
                    <div
                      key={item.rowId}
                      className="flex items-center gap-3 rounded-xl border border-[#E5E7EB] p-2.5 text-xs"
                    >
                      <img
                        src={item.images[0] || "/images/products/kashmiri-red-apples.jpg"}
                        alt={item.title}
                        className="h-12 w-12 shrink-0 rounded-lg border border-[#E5E7EB] object-contain p-0.5"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold text-[#111827]">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-[#6B7280]">
                          Sell {formatPrice(item.sellingPrice)} • Net{" "}
                          <span className="font-extrabold text-[#0C831F]">
                            {formatPrice(net)}
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setBatchItems((prev) =>
                            prev.filter((x) => x.rowId !== item.rowId)
                          )
                        }
                        className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Secondary Bulk CSV / JSON Upload Mode */
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-[#111827]">
                  Bulk CSV / JSON Import
                </h3>
                <p className="mt-0.5 text-xs text-[#6B7280]">
                  Upload a spreadsheet, adjust prices, and preview payouts after{" "}
                  {commissionPct}% commission &amp; {formatPrice(shippingCharge)} shipping.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] px-3.5 py-2 text-xs font-bold text-[#111827] hover:bg-[#F4F6F8]"
                >
                  <Download className="h-4 w-4 text-[#2874F0]" /> Download CSV Template
                </button>
                <button
                  type="button"
                  onClick={handleLoadSampleRows}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#EEF2FF] px-3.5 py-2 text-xs font-bold text-[#2874F0] hover:bg-blue-100"
                >
                  Load Sample 3 Products
                </button>
              </div>
            </div>

            <label
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const f = e.dataTransfer.files?.[0];
                if (f) void parseUploadedFile(f);
              }}
              className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition ${
                isDragging
                  ? "border-[#0C831F] bg-[#ECFDF5]"
                  : "border-[#E5E7EB] bg-[#F9FAFB] hover:border-[#2874F0]"
              }`}
            >
              <UploadCloud className="h-8 w-8 text-[#2874F0]" />
              <p className="mt-2 text-xs font-extrabold text-[#111827]">
                Click to choose CSV or JSON file, or drag &amp; drop here
              </p>
              <p className="mt-0.5 text-[11px] text-[#6B7280]">
                Columns: title, category, mrp, selling_price, stock, variant, description,
                image_url
              </p>
              <input
                type="file"
                accept=".csv,.json,text/csv,application/json"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void parseUploadedFile(f);
                  e.target.value = "";
                }}
              />
            </label>

            {parseErrors.length > 0 && (
              <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                <p className="flex items-center gap-1.5 font-extrabold">
                  <AlertCircle className="h-4 w-4" /> Validation Issues
                </p>
                <ul className="mt-1 list-disc pl-5">
                  {parseErrors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {rows.length > 0 && (
            <div className="space-y-3 rounded-2xl border border-[#E5E7EB] bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-extrabold text-[#111827]">
                    Price Selection Preview ({rows.length} Products)
                  </h3>
                  <p className="text-[11px] text-[#6B7280]">
                    Net Payout = Selling Price − {commissionPct}% Fee −{" "}
                    {formatPrice(shippingCharge)} Shipping.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] px-2.5 py-1.5 text-xs">
                    <Percent className="h-3.5 w-3.5 text-[#0C831F]" />
                    <input
                      type="number"
                      min={0}
                      max={80}
                      value={bulkDiscountPct}
                      onChange={(e) => setBulkDiscountPct(e.target.value)}
                      className="w-12 font-bold outline-none"
                    />
                    <span className="text-[#6B7280]">% off MRP</span>
                    <button
                      type="button"
                      onClick={applyBulkDiscount}
                      className="ml-1 rounded-lg bg-[#111827] px-2 py-1 text-[11px] font-bold text-white"
                    >
                      Apply All
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handlePublishCsvCatalog}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0C831F] px-4 text-xs font-extrabold text-white hover:bg-[#096A19]"
                  >
                    Publish Catalog ({rows.length})
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E5E7EB] bg-[#F4F6F8] text-[#6B7280]">
                    <tr>
                      <th className="p-2.5">Product Title</th>
                      <th className="p-2.5">Category</th>
                      <th className="p-2.5">MRP (₹)</th>
                      <th className="p-2.5">Selling Price (₹)</th>
                      <th className="p-2.5">Fee + Shipping</th>
                      <th className="p-2.5">Net Payout</th>
                      <th className="p-2.5">Stock</th>
                      <th className="p-2.5">Remove</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {rows.map((r) => {
                      const pct = getEffectiveCommissionPct(
                        seller.id,
                        r.categorySlug
                      );
                      const fee = Math.round((r.sellingPrice * pct) / 100);
                      const net = r.sellingPrice - fee - shippingCharge;
                      const invalidPrice = r.sellingPrice <= 0 || r.sellingPrice > r.mrp;
                      return (
                        <tr key={r.rowId}>
                          <td className="p-2.5 font-bold text-[#111827]">
                            <input
                              type="text"
                              value={r.title}
                              onChange={(e) =>
                                setRows((prev) =>
                                  prev.map((x) =>
                                    x.rowId === r.rowId
                                      ? { ...x, title: e.target.value }
                                      : x
                                  )
                                )
                              }
                              className="h-8 w-44 rounded-lg border border-[#E5E7EB] px-2 font-bold"
                            />
                          </td>
                          <td className="p-2.5">
                            <select
                              value={r.categorySlug}
                              onChange={(e) =>
                                setRows((prev) =>
                                  prev.map((x) =>
                                    x.rowId === r.rowId
                                      ? {
                                          ...x,
                                          categorySlug: e.target
                                            .value as CategorySlug,
                                        }
                                      : x
                                  )
                                )
                              }
                              className="h-8 rounded-lg border border-[#E5E7EB] bg-white px-2"
                            >
                              {VALID_CATEGORIES.map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="p-2.5">
                            <input
                              type="number"
                              min={1}
                              value={r.mrp}
                              onChange={(e) =>
                                setRows((prev) =>
                                  prev.map((x) =>
                                    x.rowId === r.rowId
                                      ? { ...x, mrp: Number(e.target.value) || 0 }
                                      : x
                                  )
                                )
                              }
                              className="h-8 w-20 rounded-lg border border-[#E5E7EB] px-2 font-semibold"
                            />
                          </td>
                          <td className="p-2.5">
                            <input
                              type="number"
                              min={1}
                              value={r.sellingPrice}
                              onChange={(e) =>
                                setRows((prev) =>
                                  prev.map((x) =>
                                    x.rowId === r.rowId
                                      ? {
                                          ...x,
                                          sellingPrice: Number(e.target.value) || 0,
                                        }
                                      : x
                                  )
                                )
                              }
                              className={`h-8 w-24 rounded-lg border px-2 font-extrabold ${
                                invalidPrice
                                  ? "border-red-500 text-red-600"
                                  : "border-[#0C831F] text-[#0C831F]"
                              }`}
                            />
                          </td>
                          <td className="p-2.5 font-semibold text-[#2874F0]">
                            −{formatPrice(fee)} −{formatPrice(shippingCharge)}
                          </td>
                          <td
                            className={`p-2.5 font-extrabold ${
                              net > 0 ? "text-[#0C831F]" : "text-red-600"
                            }`}
                          >
                            {formatPrice(net)}
                          </td>
                          <td className="p-2.5">
                            <input
                              type="number"
                              min={0}
                              value={r.stock}
                              onChange={(e) =>
                                setRows((prev) =>
                                  prev.map((x) =>
                                    x.rowId === r.rowId
                                      ? { ...x, stock: Number(e.target.value) || 0 }
                                      : x
                                  )
                                )
                              }
                              className="h-8 w-16 rounded-lg border border-[#E5E7EB] px-2"
                            />
                          </td>
                          <td className="p-2.5">
                            <button
                              type="button"
                              onClick={() =>
                                setRows((prev) =>
                                  prev.filter((x) => x.rowId !== r.rowId)
                                )
                              }
                              className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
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
      )}
    </div>
  );
}
