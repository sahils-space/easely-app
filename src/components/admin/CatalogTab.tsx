"use client";

import React, { useState } from "react";
import { Edit3, Plus, Search, Trash2, X } from "lucide-react";
import { formatPrice } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";
import { buildProductGallery } from "@/data/productImages";
import { CategorySlug, Product } from "@/types/store";
import { resizeImageToDataUrl } from "@/lib/imageUpload";

export function CatalogTab() {
  const {
    products,
    categories,
    sellers,
    upsertProduct,
    deleteProduct,
    clearAllProducts,
  } = useStore();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Product | null>(null);
  const [isNew, setIsNew] = useState(false);

  // Form state
  const [title, setTitle] = useState("");
  const [brand, setBrand] = useState("");
  const [categorySlug, setCategorySlug] = useState<CategorySlug>("groceries");
  const [subcategory, setSubcategory] = useState("Fresh Produce");
  const [variantLabel, setVariantLabel] = useState("1 Unit");
  const [price, setPrice] = useState("199");
  const [mrp, setMrp] = useState("249");
  const [stock, setStock] = useState("25");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [deliveryType, setDeliveryType] = useState<"free" | "standard">("standard");

  const filtered = products.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.title.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q) ||
      p.categorySlug.toLowerCase().includes(q)
    );
  });

  const openCreate = () => {
    setIsNew(true);
    setEditing({
      id: `prod-${Date.now()}`,
      slug: "",
      sellerId: sellers[0]?.id ?? "seller-valleyfresh",
      title: "",
      brand: "",
      categorySlug: "groceries",
      subcategory: "Fresh Produce",
      description: "",
      highlights: ["Verified quality", "Fast dispatch"],
      specs: { Origin: "India" },
      images: [],
      variants: [],
      rating: 4.6,
      reviewCount: 1,
      reviews: [],
      tags: ["trending"],
      quickDelivery: true,
      deliveryType: "standard",
      isActive: true,
      createdAt: new Date().toISOString().slice(0, 10),
    });
    setTitle("");
    setBrand("");
    setCategorySlug("groceries");
    setSubcategory("Fresh Produce");
    setVariantLabel("500 g");
    setPrice("199");
    setMrp("249");
    setStock("30");
    setDescription("");
    setImageUrl("");
    setDeliveryType("standard");
  };

  const openEdit = (p: Product) => {
    setIsNew(false);
    setEditing(p);
    setTitle(p.title);
    setBrand(p.brand);
    setCategorySlug(p.categorySlug);
    setSubcategory(p.subcategory);
    setVariantLabel(p.variants[0]?.label ?? "Standard");
    setPrice(String(p.variants[0]?.price ?? 0));
    setMrp(String(p.variants[0]?.mrp ?? 0));
    setStock(String(p.variants[0]?.stock ?? 0));
    setDescription(p.description);
    setImageUrl(p.images[0] ?? "");
    setDeliveryType(p.deliveryType ?? "standard");
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !title.trim()) return;

    const cleanSlug =
      editing.slug ||
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    const updatedVariants = [...editing.variants];
    const firstVar = {
      id: updatedVariants[0]?.id ?? `v-${Date.now()}`,
      label: variantLabel.trim() || "Standard",
      price: Math.max(1, Number(price) || 0),
      mrp: Math.max(1, Number(mrp) || 0),
      stock: Math.max(0, Number(stock) || 0),
    };
    if (updatedVariants.length > 0) {
      updatedVariants[0] = firstVar;
    } else {
      updatedVariants.push(firstVar);
    }

    const images = imageUrl.trim()
      ? [imageUrl.trim()]
      : editing.images.length > 0
        ? editing.images
        : buildProductGallery({
            title: title.trim(),
            subtitle: brand.trim() || subcategory,
            bg1: "#ECFDF5",
            bg2: "#D1FAE5",
            accent: "#0C831F",
            emoji: "📦",
            badge: "NEW",
          });

    upsertProduct({
      ...editing,
      slug: cleanSlug,
      title: title.trim(),
      brand: brand.trim() || "OmniBrand",
      categorySlug,
      subcategory: subcategory.trim() || "General",
      description: description.trim() || `${title.trim()} — quality assured.`,
      variants: updatedVariants,
      images,
      deliveryType,
    });

    setEditing(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-3.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search catalog by title, brand, or category..."
            className="h-9 w-full rounded-xl border border-[#E5E7EB] bg-[#F4F6F8] pl-9 pr-3 text-xs font-medium"
          />
        </div>
        <div className="flex items-center gap-2">
          {products.length > 0 && (
            <button
              type="button"
              onClick={clearAllProducts}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-extrabold text-red-600 hover:bg-red-100"
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear All ({products.length})
            </button>
          )}
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0C831F] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#096A19]"
          >
            <Plus className="h-4 w-4" /> Add Product
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[#E5E7EB] bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E5E7EB] bg-[#F4F6F8] text-[#6B7280]">
            <tr>
              <th className="p-3">Product</th>
              <th className="p-3">Category</th>
              <th className="p-3">Variant</th>
              <th className="p-3">Price / MRP</th>
              <th className="p-3">Stock</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {filtered.map((p) => {
              const v = p.variants[0];
              return (
                <tr key={p.id} className="hover:bg-[#F4F6F8]/60">
                  <td className="p-3">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={p.images[0]}
                        alt={p.title}
                        className="h-10 w-10 rounded-lg border border-[#E5E7EB] object-cover"
                      />
                      <div>
                        <p className="font-bold text-[#111827]">{p.title}</p>
                        <p className="text-[#6B7280]">{p.brand}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-3 capitalize">{p.categorySlug}</td>
                  <td className="p-3">{v?.label}</td>
                  <td className="p-3">
                    <span className="font-extrabold text-[#111827]">
                      {formatPrice(v?.price ?? 0)}
                    </span>{" "}
                    <span className="text-[#6B7280] line-through">
                      {formatPrice(v?.mrp ?? 0)}
                    </span>
                  </td>
                  <td className="p-3">
                    <span
                      className={`rounded-md px-2 py-0.5 font-bold ${
                        (v?.stock ?? 0) <= 10
                          ? "bg-red-50 text-red-600"
                          : "bg-[#ECFDF5] text-[#0C831F]"
                      }`}
                    >
                      {v?.stock ?? 0}
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="rounded-lg border border-[#E5E7EB] p-1.5 text-[#2874F0] hover:bg-[#EFF6FF]"
                        aria-label={`Edit ${p.title}`}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteProduct(p.id)}
                        className="rounded-lg border border-[#E5E7EB] p-1.5 text-red-600 hover:bg-red-50"
                        aria-label={`Delete ${p.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={isNew ? "Add New Product" : "Edit Product"}
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <h3 className="text-base font-extrabold text-[#111827]">
                {isNew ? "Add New Product" : "Edit Product"}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg p-1 text-[#6B7280]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
              <div className="sm:col-span-2 space-y-2">
                <label className="block font-bold text-[#6B7280]">
                  Product Photo (Upload Image or Paste URL)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {imageUrl && (
                    <img
                      src={imageUrl}
                      alt="Preview"
                      className="h-12 w-12 rounded-xl border border-[#E5E7EB] object-cover"
                    />
                  )}
                  <label className="cursor-pointer rounded-xl border border-[#2874F0] bg-[#EFF6FF] px-3 py-2 font-bold text-[#2874F0] hover:bg-[#DBEAFE]">
                    Upload Photo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const dataUrl = await resizeImageToDataUrl(f);
                        setImageUrl(dataUrl);
                      }}
                    />
                  </label>
                  <input
                    type="text"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="Or paste image URL (https://...)"
                    className="h-9 flex-1 min-w-[160px] rounded-xl border border-[#E5E7EB] px-3"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block font-bold text-[#6B7280]">
                  Product Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-medium"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-[#6B7280]">
                  Brand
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
                  Category
                </label>
                <select
                  value={categorySlug}
                  onChange={(e) => setCategorySlug(e.target.value as CategorySlug)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-medium"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-bold text-[#6B7280]">
                  Primary Variant Label
                </label>
                <input
                  type="text"
                  value={variantLabel}
                  onChange={(e) => setVariantLabel(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-medium"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-[#6B7280]">
                  Selling Price (₹) *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-bold"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-[#6B7280]">
                  MRP (₹) *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={mrp}
                  onChange={(e) => setMrp(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-medium"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-[#6B7280]">
                  Stock Quantity *
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-medium"
                />
              </div>

              <div className="sm:col-span-2 space-y-2">
                <label className="block font-bold text-[#6B7280]">
                  Product Photo (Upload Image or Paste URL)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {imageUrl && (
                    <img
                      src={imageUrl}
                      alt="Preview"
                      className="h-12 w-12 rounded-xl border border-[#E5E7EB] object-cover"
                    />
                  )}
                  <label className="cursor-pointer rounded-xl border border-[#2874F0] bg-[#EFF6FF] px-3 py-2 font-bold text-[#2874F0] hover:bg-[#DBEAFE]">
                    Upload Photo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const dataUrl = await resizeImageToDataUrl(f);
                        setImageUrl(dataUrl);
                      }}
                    />
                  </label>
                  <input
                    type="text"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="Or paste image URL (https://...)"
                    className="h-9 flex-1 min-w-[160px] rounded-xl border border-[#E5E7EB] px-3"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block font-bold text-[#6B7280]">
                  Delivery Option
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDeliveryType("standard")}
                    className={`rounded-xl border px-3 py-2 text-left font-bold ${
                      deliveryType === "standard"
                        ? "border-[#111827] bg-[#F9FAFB] text-[#111827]"
                        : "border-[#E5E7EB] text-[#6B7280]"
                    }`}
                  >
                    Standard / Default (₹80)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryType("free")}
                    className={`rounded-xl border px-3 py-2 text-left font-bold ${
                      deliveryType === "free"
                        ? "border-[#0C831F] bg-[#ECFDF5] text-[#0C831F]"
                        : "border-[#E5E7EB] text-[#6B7280]"
                    }`}
                  >
                    Free Delivery (₹0)
                  </button>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block font-bold text-[#6B7280]">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E7EB] p-3 font-medium"
                />
              </div>

              <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-xl border border-[#E5E7EB] px-4 py-2 font-bold text-[#6B7280]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#0C831F] px-5 py-2 font-extrabold text-white hover:bg-[#096A19]"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
