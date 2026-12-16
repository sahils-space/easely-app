import {
  Category,
  CommissionConfig,
  Coupon,
  CustomerProfile,
  DeliveryZone,
  HeroBanner,
  Order,
  PayoutLedgerEntry,
  Product,
  ProductReport,
  Seller,
} from "@/types/store";

export const SEED_SELLERS: Seller[] = [];

export const SEED_COMMISSION_CONFIG: CommissionConfig = {
  globalDefaultPct: 5,
  categoryRates: {
    groceries: 5,
    electronics: 5,
    fashion: 5,
    books: 5,
    "home-kitchen": 5,
    "personal-care": 5,
    "snacks-drinks": 5,
    "sports-toys": 5,
  },
};

export const SEED_CATEGORIES: Category[] = [
  {
    id: "cat-groceries",
    slug: "groceries",
    name: "Groceries & Daily",
    shortName: "Groceries",
    icon: "🥦",
    color: "#ECFDF5",
    subcategories: ["Fresh Produce", "Dairy & Bread", "Atta, Rice & Dal", "Oils & Spices"],
    quickDeliveryEligible: true,
  },
  {
    id: "cat-electronics",
    slug: "electronics",
    name: "Electronics",
    shortName: "Electronics",
    icon: "🎧",
    color: "#EFF6FF",
    subcategories: ["Audio", "Smartwatches", "Chargers & Cables", "Smart Accessories"],
    quickDeliveryEligible: false,
  },
  {
    id: "cat-fashion",
    slug: "fashion",
    name: "Fashion",
    shortName: "Fashion",
    icon: "👕",
    color: "#FDF2F8",
    subcategories: ["Men's Wear", "Women's Wear", "Footwear", "Everyday Basics"],
    quickDeliveryEligible: false,
  },
  {
    id: "cat-books",
    slug: "books",
    name: "Books & Study",
    shortName: "Books",
    icon: "📚",
    color: "#FEF3C7",
    subcategories: ["Competitive Exams", "Fiction & Non-Fiction", "Notebooks & Pens", "Desk Organizers"],
    quickDeliveryEligible: true,
  },
  {
    id: "cat-home",
    slug: "home-kitchen",
    name: "Home & Kitchen",
    shortName: "Home",
    icon: "🍳",
    color: "#F3F4F6",
    subcategories: ["Cookware", "Storage & Containers", "Appliances", "Cleaning"],
    quickDeliveryEligible: true,
  },
  {
    id: "cat-personal-care",
    slug: "personal-care",
    name: "Personal Care",
    shortName: "Care",
    icon: "🧴",
    color: "#F0FDF4",
    subcategories: ["Skin Care", "Hair Care", "Bath & Body", "Oral Care"],
    quickDeliveryEligible: true,
  },
  {
    id: "cat-snacks",
    slug: "snacks-drinks",
    name: "Snacks & Drinks",
    shortName: "Snacks",
    icon: "🥤",
    color: "#FFF7ED",
    subcategories: ["Chips & Namkeen", "Chocolates", "Cold Drinks & Juices", "Tea & Coffee"],
    quickDeliveryEligible: true,
  },
  {
    id: "cat-sports",
    slug: "sports-toys",
    name: "Sports & Toys",
    shortName: "Sports",
    icon: "⚽",
    color: "#EEF2FF",
    subcategories: ["Fitness Gear", "Outdoor Sports", "Board Games", "Kids Toys"],
    quickDeliveryEligible: false,
  },
];

export const SEED_ZONES: DeliveryZone[] = [];

export const SEED_COUPONS: Coupon[] = [];

export const SEED_BANNERS: HeroBanner[] = [
  {
    id: "bnr-1",
    title: "Fast Dispatch Across Kashmir",
    subtitle: "JKBOSE book sets, spiral copies, novels & electronics dispatched fast.",
    badge: "FAST DISPATCH",
    ctaText: "Browse Books & Study",
    ctaLink: "/categories?cat=books",
    bgGradient: "linear-gradient(135deg, #00796B 0%, #00B14F 100%)",
    isActive: true,
  },
  {
    id: "bnr-2",
    title: "Mega Electronics & Audio Fest",
    subtitle: "Up to 55% OFF on ANC earbuds, smartwatches & fast chargers.",
    badge: "FLASH DEALS",
    ctaText: "Explore Electronics",
    ctaLink: "/categories?cat=electronics",
    bgGradient: "linear-gradient(135deg, #1D4ED8 0%, #2874F0 100%)",
    isActive: true,
  },
  {
    id: "bnr-3",
    title: "Everyday Fashion & Study Picks",
    subtitle: "Explore curated essentials, stationery & electronics at great value.",
    badge: "EXTRA SAVINGS",
    ctaText: "Browse All Deals",
    ctaLink: "/categories",
    bgGradient: "linear-gradient(135deg, #EA580C 0%, #FF9900 100%)",
    isActive: true,
  },
];


export const SEED_PRODUCTS: Product[] = [];

export const SEED_REPORTS: ProductReport[] = [];

export const SEED_PAYOUT_LEDGER: PayoutLedgerEntry[] = [];

export const SEED_CUSTOMER: CustomerProfile = {
  id: "guest",
  name: "",
  phone: "",
  email: "",
  isLoggedIn: false,
  addresses: [],
  wishlist: [],
  recentlyViewed: [],
  recentSearches: [],
};

export const SEED_ORDERS: Order[] = [];
