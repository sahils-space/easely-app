"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ImagePlus,
  Plus,
  RotateCcw,
  Save,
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
import { CategorySlug, Product, ProductVariant, Seller } from "@/types/store";

interface VariantDraft {
  id: string;
  label: string;
  sku: string;
  mrp: string;
  price: string;
  stock: string;
}

export function AdvancedProductUploader({
  seller,
  initialProduct,
  onSaved,
  onCancel,
}: {
  seller: Seller;
  initialProduct?: Product | null;
  onSaved: (message: string) => void;
  onCancel?: () => void;
}) {
  const { categories, getEffectiveCommissionPct, upsertProduct } = useStore();

  const defaultCatObj = useMemo(
    () =>
      categories.find(
        (c) => c.slug === (initialProduct?.categorySlug ?? seller.primaryCategory)
      ) ?? categories[0],
    [categories, initialProduct?.categorySlug, seller.primaryCategory]
  );

  const [title, setTitle] = useState(initialProduct?.title ?? "");
  const [brand, setBrand] = useState(initialProduct?.brand ?? seller.storeName);
  const [categorySlug, setCategorySlug] = useState<CategorySlug>(
    initialProduct?.categorySlug ?? defaultCatObj?.slug ?? seller.primaryCategory
  );
  const [subcategory, setSubcategory] = useState(
    initialProduct?.subcategory ?? defaultCatObj?.subcategories[0] ?? "General"
  );
  const [description, setDescription] = useState(initialProduct?.description ?? "");
  const [highlights, setHighlights] = useState<string[]>(
    initialProduct?.highlights?.length
      ? initialProduct.highlights
      : ["100% Genuine & Quality Checked", "Fast Dispatch from Verified Seller"]
  );
  const [highlightInput, setHighlightInput] = useState("");
  const [returnPolicy, setReturnPolicy] = useState<
    "3-Day Replacement" | "7-Day Return" | "Non-Returnable"
  >(initialProduct?.returnPolicy ?? "7-Day Return");
  const [quickDelivery, setQuickDelivery] = useState(
    initialProduct?.quickDelivery ?? true
  );
  const [deliveryType, setDeliveryType] = useState<"free" | "standard">(
    initialProduct?.deliveryType ?? "standard"
  );
  const [images, setImages] = useState<string[]>(initialProduct?.images ?? []);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const [variants, setVariants] = useState<VariantDraft[]>(() => {
    if (initialProduct?.variants?.length) {
      return initialProduct.variants.map((v) => ({
        id: v.id,
        label: v.label,
        sku: v.sku ?? "",
        mrp: String(v.mrp),
        price: String(v.price),
        stock: String(v.stock),
      }));
    }
    return [
      {
        id: `v-${Date.now()}`,
        label: "1 Unit",
        sku: `SKU-${Math.floor(1000 + Math.random() * 9000)}`,
        mrp: "500",
        price: "400",
        stock: "25",
      },
    ];
  });

  const [formError, setFormError] = useState<string | null>(null);

  const activeCategoryObj = useMemo(
    () => categories.find((c) => c.slug === categorySlug) ?? categories[0],
    [categories, categorySlug]
  );

  const commissionPct = getEffectiveCommissionPct(seller.id, categorySlug);
  const shippingCharge = appConfig.shippingFeePerOrder;

  const primaryVariant = variants[0];
  const numMrp = Math.max(0, Number(primaryVariant?.mrp) || 0);
  const numSelling = Math.max(0, Number(primaryVariant?.price) || 0);
  const commissionAmt = Math.round((numSelling * commissionPct) / 100);
  const netReceive = numSelling - commissionAmt - shippingCharge;
  const discountPct =
    numMrp > 0 && numSelling > 0 && numMrp >= numSelling
      ? Math.round(((numMrp - numSelling) / numMrp) * 100)
      : 0;
  const minPositivePrice =
    Math.ceil(shippingCharge / (1 - commissionPct / 100)) + 1;

  const handleCategoryChange = (nextSlug: CategorySlug) => {
    setCategorySlug(nextSlug);
    const cat = categories.find((c) => c.slug === nextSlug);
    setSubcategory(cat?.subcategories[0] ?? "General");
  };

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setFormError(null);
    const slots = Math.max(0, 5 - images.length);
    if (slots === 0) {
      setFormError("Maximum 5 images per product.");
      return;
    }
    const uploaded: string[] = [];
    for (const file of Array.from(files).slice(0, slots)) {
      if (!file.type.startsWith("image/")) continue;
      try {
        uploaded.push(await resizeImageToDataUrl(file));
      } catch {
        // ignore invalid file
      }
    }
    if (uploaded.length > 0) {
      setImages((prev) => [...prev, ...uploaded].slice(0, 5));
    }
  };

  const moveImage = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= images.length) return;
    setImages((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, item);
      return copy;
    });
  };

  const addHighlight = () => {
    const clean = highlightInput.trim();
    if (!clean) return;
    setHighlights((prev) => [...prev, clean]);
    setHighlightInput("");
  };

  const addVariantRow = () => {
    setVariants((prev) => [
      ...prev,
      {
        id: `v-${Date.now()}-${prev.length}`,
        label: "",
        sku: `SKU-${Math.floor(1000 + Math.random() * 9000)}`,
        mrp: primaryVariant?.mrp || "500",
        price: primaryVariant?.price || "400",
        stock: "20",
      },
    ]);
  };

  const updateVariant = (id: string, patch: Partial<VariantDraft>) => {
    setVariants((prev) =>
      prev.map((v) => (v.id === id ? { ...v, ...patch } : v))
    );
  };

  const handleSubmit = (publishLive: boolean) => {
    if (!title.trim()) {
      setFormError("Please enter a Product Title.");
      return;
    }
    if (images.length === 0) {
      setFormError("Please upload at least 1 product image.");
      return;
    }

    const builtVariants: ProductVariant[] = [];
    for (let i = 0; i < variants.length; i++) {
      const v = variants[i];
      const mrp = Number(v.mrp);
      const price = Number(v.price);
      const stock = Math.max(0, Math.round(Number(v.stock) || 0));
      const comm = Math.round((price * commissionPct) / 100);
      if (!v.label.trim()) {
        setFormError(`Variant #${i + 1}: please enter a label (e.g. 500g, L, Black).`);
        return;
      }
      if (!Number.isFinite(mrp) || !Number.isFinite(price) || price <= 0 || mrp <= 0) {
        setFormError(`Variant "${v.label}": MRP and Selling Price must be > ₹0.`);
        return;
      }
      if (price > mrp) {
        setFormError(`Variant "${v.label}": Selling Price cannot exceed MRP.`);
        return;
      }
      if (price <= comm + shippingCharge) {
        setFormError(
          `Variant "${v.label}": Selling Price must be above ${formatPrice(minPositivePrice - 1)} after ${formatPrice(shippingCharge)} shipping and ${commissionPct}% fee.`
        );
        return;
      }
      builtVariants.push({
        id: v.id,
        label: v.label.trim(),
        sku: v.sku.trim() || undefined,
        mrp: Math.round(mrp),
        price: Math.round(price),
        stock,
      });
    }

    setFormError(null);
    const id = initialProduct?.id ?? `prod-${Date.now()}`;
    const slug =
      initialProduct?.slug ||
      `${title
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")}-${String(Date.now()).slice(-4)}`;

    const product: Product = {
      id,
      slug,
      sellerId: seller.id,
      title: title.trim(),
      brand: brand.trim() || seller.storeName,
      categorySlug,
      subcategory: subcategory || activeCategoryObj?.subcategories[0] || "General",
      description:
        description.trim() || `${title.trim()} sold directly by ${seller.storeName}.`,
      highlights: highlights.filter(Boolean),
      specs: {
        Brand: brand.trim() || seller.storeName,
        "Return Policy": returnPolicy,
        Dispatch: seller.dispatchTime ?? "24 Hrs",
      },
      images,
      variants: builtVariants,
      rating: initialProduct?.rating ?? 4.6,
      reviewCount: initialProduct?.reviewCount ?? 1,
      reviews: initialProduct?.reviews ?? [],
      tags: initialProduct?.tags ?? ["trending"],
      quickDelivery,
      deliveryType,
      isActive: publishLive,
      returnPolicy,
      createdAt: initialProduct?.createdAt ?? new Date().toISOString().slice(0, 10),
    };

    upsertProduct(product);
    onSaved(
      publishLive
        ? `"${product.title}" published live to storefront!`
        : `"${product.title}" saved as Draft.`
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E5E7EB] bg-white p-4">
        <div>
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[#111827]">
            <Sparkles className="h-5 w-5 text-[#0C831F]" />
            {initialProduct ? `Edit Product: ${initialProduct.title}` : "Add / Upload New Product"}
          </h2>
          <p className="text-xs text-[#6B7280]">
            Upload up to 5 photos, add variants (size/weight/color), and preview your net settlement.
          </p>
        </div>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-[#E5E7EB] px-3 py-1.5 text-xs font-bold text-[#6B7280] hover:bg-[#F9FAFB]"
          >
            Cancel
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left 7 cols: Images, Product Details, Variants */}
        <div className="space-y-4 lg:col-span-7">
          {/* 1. Multi-Image Manager */}
          <div className="space-y-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-[#111827]">
                1. Product Photos (1–5 images) *
              </span>
              <span className="text-[11px] font-semibold text-[#6B7280]">
                {images.length}/5 uploaded
              </span>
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
                void handleUploadFiles(e.dataTransfer.files);
              }}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 text-center transition ${
                isDragging
                  ? "border-[#0C831F] bg-[#ECFDF5]"
                  : "border-[#D1D5DB] bg-[#F9FAFB] hover:border-[#0C831F]"
              }`}
            >
              <ImagePlus className="h-7 w-7 text-[#0C831F]" />
              <p className="mt-1.5 text-xs font-extrabold text-[#111827]">
                Upload photos from phone or computer
              </p>
              <p className="mt-0.5 text-[11px] text-[#6B7280]">
                JPG, PNG, WEBP • Use arrows to reorder; #1 is Primary Cover
              </p>
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  void handleUploadFiles(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>

            {images.length > 0 && (
              <div className="flex flex-wrap gap-3">
                {images.map((src, idx) => (
                  <div
                    key={`${idx}-${src.slice(0, 20)}`}
                    className={`relative w-20 overflow-hidden rounded-xl border-2 bg-white ${
                      idx === 0 ? "border-[#0C831F]" : "border-[#E5E7EB]"
                    }`}
                  >
                    <img
                      src={src}
                      alt={`Product ${idx + 1}`}
                      className="h-16 w-full object-contain p-1"
                    />
                    <div className="flex items-center justify-between border-t border-[#E5E7EB] bg-[#F9FAFB] px-1 py-0.5 text-[9px]">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveImage(idx, -1)}
                        className="p-0.5 text-[#111827] disabled:opacity-30"
                        title="Move left"
                      >
                        <ArrowLeft className="h-3 w-3" />
                      </button>
                      <span className="font-extrabold text-[#0C831F]">
                        {idx === 0 ? "Primary" : `#${idx + 1}`}
                      </span>
                      <button
                        type="button"
                        disabled={idx === images.length - 1}
                        onClick={() => moveImage(idx, 1)}
                        className="p-0.5 text-[#111827] disabled:opacity-30"
                        title="Move right"
                      >
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setImages((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Remove photo"
                      className="absolute right-0.5 top-0.5 rounded-full bg-black/70 p-0.5 text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <input
                type="url"
                placeholder="Or paste optional image URL (https://...)"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                className="h-9 flex-1 rounded-xl border border-[#E5E7EB] px-3 text-xs font-medium"
              />
              <button
                type="button"
                onClick={() => {
                  const u = imageUrlInput.trim();
                  if (!u || images.length >= 5) return;
                  setImages((prev) => [...prev, u]);
                  setImageUrlInput("");
                }}
                className="h-9 rounded-xl border border-[#E5E7EB] px-3 text-xs font-bold text-[#111827] hover:bg-[#F9FAFB]"
              >
                Add URL
              </button>
            </div>
          </div>

          {/* 2. Product Details */}
          <div className="space-y-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:p-5 text-xs">
            <p className="font-extrabold text-[#111827]">2. Product Details</p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block font-bold text-[#6B7280]">
                  Product Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Organic Kashmiri Almonds"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-semibold"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-[#6B7280]">
                  Brand Name
                </label>
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-medium"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-[#6B7280]">
                  Return Policy
                </label>
                <select
                  value={returnPolicy}
                  onChange={(e) =>
                    setReturnPolicy(
                      e.target.value as
                        | "3-Day Replacement"
                        | "7-Day Return"
                        | "Non-Returnable"
                    )
                  }
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 font-medium"
                >
                  <option value="7-Day Return">7-Day Return</option>
                  <option value="3-Day Replacement">3-Day Replacement</option>
                  <option value="Non-Returnable">Non-Returnable</option>
                </select>
              </div>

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
                  {(activeCategoryObj?.subcategories ?? ["General"]).map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                  <option value="Seller Catalog">Seller Catalog</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block font-bold text-[#6B7280]">
                Key Highlights (Bullets shown on Product Page)
              </label>
              <div className="space-y-1.5">
                {highlights.map((h, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between rounded-lg bg-[#F9FAFB] px-3 py-1.5"
                  >
                    <span className="font-medium text-[#111827]">• {h}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setHighlights((prev) => prev.filter((_, idx) => idx !== i))
                      }
                      className="text-red-500 hover:text-red-700"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Add highlight bullet..."
                    value={highlightInput}
                    onChange={(e) => setHighlightInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addHighlight();
                      }
                    }}
                    className="h-9 flex-1 rounded-xl border border-[#E5E7EB] px-3 font-medium"
                  />
                  <button
                    type="button"
                    onClick={addHighlight}
                    className="h-9 rounded-xl border border-[#E5E7EB] px-3 font-bold text-[#111827]"
                  >
                    + Add
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1 block font-bold text-[#6B7280]">
                Full Product Description
              </label>
              <textarea
                rows={3}
                placeholder="Describe material, pack size, usage, warranty..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-[#E5E7EB] p-3 font-medium"
              />
            </div>

            <div className="space-y-2 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3">
              <div className="flex items-center justify-between">
                <label className="font-extrabold text-[#111827]">
                  Customer Delivery Option
                </label>
                <span className="text-[10px] font-semibold text-[#6B7280]">
                  Free above ₹1,299 &amp; pincode 193121
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDeliveryType("standard")}
                  className={`rounded-xl border px-3 py-2 text-left text-xs font-extrabold transition ${
                    deliveryType === "standard"
                      ? "border-[#111827] bg-white text-[#111827] shadow-sm"
                      : "border-[#E5E7EB] bg-transparent text-[#6B7280] hover:bg-white"
                  }`}
                >
                  Standard / Default (₹80)
                </button>
                <button
                  type="button"
                  onClick={() => setDeliveryType("free")}
                  className={`rounded-xl border px-3 py-2 text-left text-xs font-extrabold transition ${
                    deliveryType === "free"
                      ? "border-[#00B14F] bg-[#E6F9EE] text-[#00796B] shadow-sm"
                      : "border-[#E5E7EB] bg-transparent text-[#6B7280] hover:bg-white"
                  }`}
                >
                  Free Delivery (₹0)
                </button>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 pt-1 text-[11px] font-semibold text-[#4B5563]">
                <input
                  type="checkbox"
                  checked={quickDelivery}
                  onChange={(e) => setQuickDelivery(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#0C831F]"
                />
                Fast Dispatch Eligible
              </label>
            </div>
          </div>
        </div>

        {/* Right 5 cols: Multi-Variant Pricing + Live Settlement Calculator */}
        <div className="space-y-4 lg:col-span-5">
          <div className="space-y-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:p-5 text-xs">
            <div className="flex items-center justify-between">
              <p className="font-extrabold text-[#111827]">
                3. Variants, Pricing &amp; Stock
              </p>
              <button
                type="button"
                onClick={addVariantRow}
                className="inline-flex items-center gap-1 rounded-lg bg-[#EEF2FF] px-2.5 py-1 text-[11px] font-extrabold text-[#2874F0] hover:bg-blue-100"
              >
                <Plus className="h-3.5 w-3.5" /> Add Variant
              </button>
            </div>

            <div className="space-y-3">
              {variants.map((v, idx) => (
                <div
                  key={v.id}
                  className="space-y-2 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold text-[#111827]">
                      Variant #{idx + 1} {idx === 0 ? "(Primary)" : ""}
                    </span>
                    {variants.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setVariants((prev) => prev.filter((x) => x.id !== v.id))
                        }
                        className="text-red-500 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-0.5 block text-[10px] font-bold text-[#6B7280]">
                        Label (e.g. 500g / M / Black) *
                      </label>
                      <input
                        type="text"
                        value={v.label}
                        onChange={(e) =>
                          updateVariant(v.id, { label: e.target.value })
                        }
                        className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 font-semibold"
                      />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[10px] font-bold text-[#6B7280]">
                        SKU
                      </label>
                      <input
                        type="text"
                        value={v.sku}
                        onChange={(e) =>
                          updateVariant(v.id, { sku: e.target.value })
                        }
                        className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 font-medium"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="mb-0.5 block text-[10px] font-bold text-[#6B7280]">
                        MRP (₹) *
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={v.mrp}
                        onChange={(e) =>
                          updateVariant(v.id, { mrp: e.target.value })
                        }
                        className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 font-bold"
                      />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[10px] font-bold text-[#6B7280]">
                        Selling (₹) *
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={v.price}
                        onChange={(e) =>
                          updateVariant(v.id, { price: e.target.value })
                        }
                        className="h-9 w-full rounded-lg border border-[#0C831F] bg-white px-2.5 font-extrabold text-[#0C831F]"
                      />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[10px] font-bold text-[#6B7280]">
                        Stock *
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={v.stock}
                        onChange={(e) =>
                          updateVariant(v.id, { stock: e.target.value })
                        }
                        className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 font-bold"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Live Settlement Calculator */}
            <div className="space-y-2 rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#111827]">
                  Your Earnings Breakdown (Primary)
                </span>
                {discountPct > 0 && (
                  <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-extrabold text-[#0C831F]">
                    {discountPct}% OFF
                  </span>
                )}
              </div>

              <div className="flex justify-between text-[#374151]">
                <span>Selling Price</span>
                <span className="font-bold text-[#111827]">
                  {formatPrice(numSelling)}
                </span>
              </div>
              <div className="flex justify-between text-[#2874F0]">
                <span>Platform Commission ({commissionPct}%)</span>
                <span className="font-bold">− {formatPrice(commissionAmt)}</span>
              </div>
              <div className="flex justify-between text-[#6B7280]">
                <span className="inline-flex items-center gap-1">
                  <Truck className="h-3.5 w-3.5" /> Shipping Charge (Flat)
                </span>
                <span className="font-bold">− {formatPrice(shippingCharge)}</span>
              </div>
              <div className="flex items-center justify-between border-t border-dashed border-[#D1D5DB] pt-2">
                <span className="font-extrabold text-[#111827]">
                  Net Amount You Receive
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

            {formError && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => handleSubmit(false)}
                className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs font-extrabold text-[#111827] hover:bg-[#F9FAFB]"
              >
                <Save className="h-4 w-4 text-[#6B7280]" /> Save as Draft
              </button>
              <button
                type="button"
                onClick={() => handleSubmit(true)}
                className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#0C831F] px-3 text-xs font-extrabold text-white hover:bg-[#096A19]"
              >
                <UploadCloud className="h-4 w-4" /> Publish Live
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-2xl border border-[#E5E7EB] bg-white p-3.5 text-[11px] text-[#6B7280]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#0C831F]" />
            <span>
              Return Policy: <strong className="text-[#111827]">{returnPolicy}</strong>{" "}
              • Dispatch: <strong className="text-[#111827]">{seller.dispatchTime ?? "24 Hrs"}</strong>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
