import type { Product, Seller } from "@/types/store";

export function getSellerSlug(
  seller: Pick<Seller, "id" | "storeName">,
  allSellers?: Array<Pick<Seller, "id" | "storeName">>
): string {
  const base =
    String(seller.storeName || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || seller.id;

  if (!allSellers || allSellers.length <= 1) return base;

  const sameBase = allSellers.filter((s) => {
    const sBase =
      String(s.storeName || "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || s.id;
    return sBase === base;
  });

  if (sameBase.length <= 1) return base;
  const idx = sameBase.findIndex((s) => s.id === seller.id);
  return idx <= 0 ? base : `${base}-${idx + 1}`;
}

export function findSellerBySlug(sellers: Seller[], sellerSlug: string): Seller | undefined {
  const normalized = String(sellerSlug || "").trim().toLowerCase();
  if (!normalized) return undefined;

  const byUniqueSlug = sellers.find((s) => getSellerSlug(s, sellers) === normalized);
  if (byUniqueSlug) return byUniqueSlug;

  const bySlug = sellers.find((s) => getSellerSlug(s) === normalized);
  if (bySlug) return bySlug;

  const byId = sellers.find((s) => s.id.toLowerCase() === normalized);
  if (byId) return byId;

  if (normalized === "jk-study-hub" || normalized === "jkstudyhub") {
    return sellers.find((s) => s.id === "seller-sahil");
  }

  return undefined;
}

export interface ShopSubWindow {
  id: string;
  label: string;
  match: (p: Product) => boolean;
}

export interface ShopWindow {
  id: string;
  label: string;
  description: string;
  match: (p: Product) => boolean;
  subWindows: ShopSubWindow[];
}

function txt(p: Product): string {
  return `${p.title} ${p.subcategory} ${p.description} ${(p.tags || []).join(" ")}`.toLowerCase();
}

function titleSub(p: Product): string {
  return `${p.title} ${p.subcategory}`.toLowerCase();
}

export const JK_STUDY_HUB_WINDOWS: ShopWindow[] = [
  {
    id: "all",
    label: "All Store Items",
    description: "Curated rails across Book Sets, Copies, Novels & Exam Stationery",
    match: () => true,
    subWindows: [],
  },
  {
    id: "school-books",
    label: "School Book Sets",
    description: "Complete JKBOSE & Foundation Book Sets for Classes 8th to 12th",
    match: (p) => {
      const sub = (p.subcategory || "").toLowerCase();
      return sub.includes("school book sets");
    },
    subWindows: [
      { id: "all-classes", label: "All Classes", match: () => true },
      {
        id: "class-9",
        label: "Class 9th",
        match: (p) => /\b(class\s*[89]|8th|9th)\b/i.test(titleSub(p)),
      },
      {
        id: "class-10",
        label: "Class 10th",
        match: (p) => /\b(class\s*10|10th|1oth)\b/i.test(titleSub(p)),
      },
      {
        id: "class-11",
        label: "Class 11th",
        match: (p) => /\b(class\s*11|11th)\b/i.test(titleSub(p)),
      },
      {
        id: "class-12",
        label: "Class 12th",
        match: (p) => /\b(class\s*12|12th)\b/i.test(titleSub(p)),
      },
      {
        id: "med",
        label: "Medical",
        match: (p) => {
          const s = titleSub(p);
          return !/\bnon[-\s]?med\b/i.test(s) && /\b(med|medical)\b/i.test(s);
        },
      },
      {
        id: "non-med",
        label: "Non-Medical",
        match: (p) => /\bnon[-\s]?med\b/i.test(titleSub(p)),
      },
      {
        id: "humanities",
        label: "Humanities",
        match: (p) => /\bhumanities\b/i.test(titleSub(p)),
      },
    ],
  },
  {
    id: "copies",
    label: "School Copies & Registers",
    description: "Spiral copies, four-line notebooks, registers & value bundles",
    match: (p) => {
      const sub = (p.subcategory || "").toLowerCase();
      const t = (p.title || "").toLowerCase();
      return sub.includes("copies & registers") || t.includes("spiral copies");
    },
    subWindows: [
      { id: "all-copies", label: "All Copies", match: () => true },
      {
        id: "spiral",
        label: "Spiral Copies",
        match: (p) => txt(p).includes("spiral"),
      },
      {
        id: "four-line",
        label: "Four-Line & Notebooks",
        match: (p) =>
          txt(p).includes("four-line") ||
          txt(p).includes("single-line") ||
          txt(p).includes("accounts book"),
      },
      {
        id: "bundles",
        label: "Value Bundles",
        match: (p) =>
          txt(p).includes("set of") ||
          txt(p).includes("pack of") ||
          txt(p).includes("bundle") ||
          txt(p).includes("6-four-line"),
      },
    ],
  },
  {
    id: "novels",
    label: "Bestselling Novels",
    description: "Self-improvement, finance, fiction, classics & competitive guides",
    match: (p) => {
      const sub = (p.subcategory || "").toLowerCase();
      const t = (p.title || "").toLowerCase();
      return sub.includes("novels & books") || sub.includes("academic reference") || t.includes("holy quran");
    },
    subWindows: [
      { id: "all-novels", label: "All Novels", match: () => true },
      {
        id: "self-improvement",
        label: "Self-Improvement & Finance",
        match: (p) => {
          const t = (p.title || "").toLowerCase();
          return (
            t.includes("atomic habits") ||
            t.includes("psychology of money") ||
            t.includes("deep work") ||
            t.includes("wings of fire") ||
            t.includes("secrets of divine love") ||
            t.includes("reclaim your heart")
          );
        },
      },
      {
        id: "fiction-classics",
        label: "Fiction & Classics",
        match: (p) => {
          const t = (p.title || "").toLowerCase();
          return !(
            t.includes("atomic habits") ||
            t.includes("psychology of money") ||
            t.includes("deep work") ||
            t.includes("wings of fire") ||
            t.includes("secrets of divine love") ||
            t.includes("reclaim your heart")
          );
        },
      },
    ],
  },
  {
    id: "stationery",
    label: "Stationery & Exam Kits",
    description: "Board exam master kits, geometry boxes, art supplies, pens & paper",
    match: (p) => {
      const sub = (p.subcategory || "").toLowerCase();
      const t = (p.title || "").toLowerCase();
      return (
        sub.includes("stationery") ||
        sub.includes("notes & pyqs") ||
        sub.includes("student services") ||
        (sub.includes("study essentials") && !t.includes("spiral copies") && !t.includes("holy quran"))
      );
    },
    subWindows: [
      { id: "all-stationery", label: "All Stationery", match: () => true },
      {
        id: "exam-kits",
        label: "Exam Master Kits",
        match: (p) => {
          const sub = (p.subcategory || "").toLowerCase();
          const t = (p.title || "").toLowerCase();
          return (
            sub.includes("notes & pyqs") ||
            sub.includes("student services") ||
            t.includes("exam") ||
            t.includes("board") ||
            t.includes("pyq")
          );
        },
      },
      {
        id: "art-geometry-paper",
        label: "Art, Geometry & Paper",
        match: (p) => {
          const sub = (p.subcategory || "").toLowerCase();
          const t = (p.title || "").toLowerCase();
          return (
            !sub.includes("notes & pyqs") &&
            !sub.includes("student services") &&
            !t.includes("exam") &&
            !t.includes("board")
          );
        },
      },
    ],
  },
];

const CATEGORY_LABELS: Record<string, string> = {
  groceries: "Groceries & Daily",
  electronics: "Electronics",
  fashion: "Fashion",
  books: "Books & Study",
  "home-kitchen": "Home & Kitchen",
  "personal-care": "Personal Care",
  "snacks-drinks": "Snacks & Drinks",
  "sports-toys": "Sports & Toys",
};

export function buildGenericSellerWindows(sellerProducts: Product[]): ShopWindow[] {
  const categorySlugs = Array.from(new Set(sellerProducts.map((p) => p.categorySlug)));

  // If seller has multiple categories, make each Category a Window with Subcategory Sub-Windows.
  // If seller has only 1 category, make each Subcategory a Window so the store stays neatly organized.
  const dynamicWindows: ShopWindow[] =
    categorySlugs.length > 1
      ? categorySlugs.map((catSlug) => {
          const catProducts = sellerProducts.filter((p) => p.categorySlug === catSlug);
          const subs = Array.from(
            new Set(catProducts.map((p) => p.subcategory).filter(Boolean))
          );
          const label = CATEGORY_LABELS[catSlug] || catSlug;
          return {
            id: `cat-${catSlug}`,
            label,
            description: `Browse ${label} (${catProducts.length} items)`,
            match: (p: Product) => p.categorySlug === catSlug,
            subWindows:
              subs.length > 1
                ? [
                    { id: `all-${catSlug}`, label: `All ${label}`, match: () => true },
                    ...subs.map((sub) => ({
                      id: `sub-${sub.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
                      label: sub,
                      match: (p: Product) => p.subcategory === sub,
                    })),
                  ]
                : [],
          };
        })
      : Array.from(new Set(sellerProducts.map((p) => p.subcategory || p.categorySlug))).map(
          (sub) => ({
            id: sub.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
            label: sub,
            description: `All ${sub} items`,
            match: (p: Product) => (p.subcategory || p.categorySlug) === sub,
            subWindows: [],
          })
        );

  return [
    {
      id: "all",
      label: "All Store Items",
      description: "Browse everything available in this store",
      match: () => true,
      subWindows: [],
    },
    ...dynamicWindows,
  ];
}

export function isEducationalStore(seller: Seller, products: Product[]): boolean {
  const slug = getSellerSlug(seller);
  if (slug === "jk-study-hub" || seller.id === "seller-sahil") return true;
  return products.some((p) => p.categorySlug === "books" && (p.subcategory || "").toLowerCase().includes("school book"));
}
