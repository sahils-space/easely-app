import {
  Category,
  CategorySlug,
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

export const SEED_ZONES: DeliveryZone[] = [
  {
    id: "zone-193121",
    pincode: "193121",
    town: "Pattan",
    district: "Baramulla",
    state: "Jammu & Kashmir",
    deliveryType: "quick",
    etaText: "15 mins",
    deliveryFee: 19,
    freeAbove: 299,
    codEnabled: true,
    isServiceable: true,
  },
  {
    id: "zone-190001",
    pincode: "190001",
    town: "Lal Chowk",
    district: "Srinagar",
    state: "Jammu & Kashmir",
    deliveryType: "quick",
    etaText: "15 mins",
    deliveryFee: 19,
    freeAbove: 299,
    codEnabled: true,
    isServiceable: true,
  },
  {
    id: "zone-193101",
    pincode: "193101",
    town: "Baramulla Town",
    district: "Baramulla",
    state: "Jammu & Kashmir",
    deliveryType: "quick",
    etaText: "25 mins",
    deliveryFee: 25,
    freeAbove: 349,
    codEnabled: true,
    isServiceable: true,
  },
  {
    id: "zone-110001",
    pincode: "110001",
    town: "Connaught Place",
    district: "New Delhi",
    state: "Delhi",
    deliveryType: "standard",
    etaText: "1–2 Day Delivery",
    deliveryFee: 39,
    freeAbove: 499,
    codEnabled: true,
    isServiceable: true,
  },
  {
    id: "zone-400001",
    pincode: "400001",
    town: "Fort",
    district: "Mumbai",
    state: "Maharashtra",
    deliveryType: "standard",
    etaText: "1–2 Day Delivery",
    deliveryFee: 39,
    freeAbove: 499,
    codEnabled: true,
    isServiceable: true,
  },
  {
    id: "zone-560001",
    pincode: "560001",
    town: "MG Road",
    district: "Bengaluru",
    state: "Karnataka",
    deliveryType: "standard",
    etaText: "1–2 Day Delivery",
    deliveryFee: 29,
    freeAbove: 399,
    codEnabled: true,
    isServiceable: true,
  },
];

export const SEED_COUPONS: Coupon[] = [
  {
    id: "cpn-welcome50",
    code: "WELCOME50",
    description: "Flat ₹50 off on orders above ₹249",
    discountType: "flat",
    discountValue: 50,
    minOrder: 249,
    isActive: true,
  },
  {
    id: "cpn-flash20",
    code: "FLASH20",
    description: "20% off up to ₹150 on orders above ₹499",
    discountType: "percent",
    discountValue: 20,
    minOrder: 499,
    maxDiscount: 150,
    isActive: true,
  },
  {
    id: "cpn-save100",
    code: "SAVE100",
    description: "Flat ₹100 off on orders above ₹999",
    discountType: "flat",
    discountValue: 100,
    minOrder: 999,
    isActive: true,
  },
];

export const SEED_BANNERS: HeroBanner[] = [
  {
    id: "bnr-1",
    title: "Fresh Groceries in 15 Mins",
    subtitle: "Farm-fresh produce, dairy & daily staples delivered at lightning speed.",
    badge: "QUICK COMMERCE",
    ctaText: "Shop Groceries",
    ctaLink: "/categories?cat=groceries",
    bgGradient: "linear-gradient(135deg, #0C831F 0%, #16A34A 100%)",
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
    subtitle: "Use code WELCOME50 for flat ₹50 off your first basket above ₹249.",
    badge: "EXTRA SAVINGS",
    ctaText: "Browse All Deals",
    ctaLink: "/categories",
    bgGradient: "linear-gradient(135deg, #EA580C 0%, #FF9900 100%)",
    isActive: true,
  },
];


function makeSeedProduct(
  idx: number,
  slug: string,
  title: string,
  brand: string,
  categorySlug: CategorySlug,
  subcategory: string,
  variantLabel: string,
  mrp: number,
  price: number,
  description: string,
  quickDelivery: boolean
): Product {
  const id = `prod-${idx}`;
  return {
    id,
    slug,
    sellerId: "seller-sahil",
    title,
    brand,
    categorySlug,
    subcategory,
    description,
    highlights: [
      "100% Genuine & Quality Checked",
      "Fast Dispatch & Easy Returns",
      "Official Verified Seller",
    ],
    specs: {
      Brand: brand,
      Pack: variantLabel,
      Category: subcategory,
    },
    images: [`/images/products/${slug}.jpg`],
    variants: [
      {
        id: `${id}-v1`,
        label: variantLabel,
        price,
        mrp,
        stock: 35,
      },
    ],
    rating: 4.7,
    reviewCount: 28 + idx * 3,
    reviews: [],
    tags: idx <= 8 ? ["trending", "bestseller"] : ["trending"],
    quickDelivery,
    isActive: true,
    createdAt: "2026-12-11",
  };
}

export const SEED_PRODUCTS: Product[] = [
  makeSeedProduct(1, "kashmiri-red-apples", "Kashmiri Red Apples", "Valley Orchard", "groceries", "Fresh Fruits", "1 kg", 180, 140, "Crisp, hand-picked Grade-A Kashmiri apples, fresh from orchard.", true),
  makeSeedProduct(2, "whole-wheat-chakki-atta", "Whole Wheat Chakki Atta", "Aashirvaad", "groceries", "Atta & Flour", "5 kg", 295, 249, "Stone-ground 100% whole wheat flour for soft rotis.", true),
  makeSeedProduct(3, "aged-basmati-rice", "Aged Basmati Rice", "Daawat", "groceries", "Rice & Grains", "1 kg", 160, 129, "Extra-long grain aromatic basmati rice, aged for fluffiness.", true),
  makeSeedProduct(4, "cold-pressed-mustard-oil", "Cold-Pressed Mustard Oil", "Fortune", "groceries", "Oil & Ghee", "1 Litre", 220, 185, "Pure kachi ghani mustard oil for rich traditional cooking.", true),

  makeSeedProduct(5, "kashmiri-kahwa-green-tea", "Kashmiri Kahwa Green Tea", "Kashmir Brew", "snacks-drinks", "Tea & Coffee", "100 g", 299, 229, "Aromatic green tea blended with saffron, cardamom, and cinnamon.", true),
  makeSeedProduct(6, "roasted-salted-almonds", "Roasted Salted Almonds", "NutriHarvest", "snacks-drinks", "Dry Fruits", "250 g", 350, 279, "Crunchy California almonds lightly roasted with sea salt.", true),
  makeSeedProduct(7, "instant-classic-coffee-jar", "Instant Classic Coffee Jar", "Nescafe", "snacks-drinks", "Tea & Coffee", "100 g", 320, 265, "Rich, smooth 100% pure instant coffee granules.", true),

  makeSeedProduct(8, "tws-wireless-earbuds-pro", "TWS Wireless Earbuds Pro", "SoundCore", "electronics", "Audio", "Matte Black", 1999, 999, "Bluetooth 5.3 earbuds with 30-hour battery life and fast USB-C charging.", false),
  makeSeedProduct(9, "20w-usb-c-fast-charger-cable", "20W USB-C Fast Charger & Cable", "VoltCharge", "electronics", "Chargers", "White", 899, 499, "Compact PD fast wall adapter with braided Type-C cable.", true),
  makeSeedProduct(10, "10000mah-slim-power-bank", "10000mAh Slim Power Bank", "Anker", "electronics", "Power Banks", "Midnight Blue", 1499, 899, "Dual-output pocket power bank with fast charging protection.", false),

  makeSeedProduct(11, "classic-cotton-pullover-hoodie", "Classic Cotton Pullover Hoodie", "UrbanLoom", "fashion", "Winterwear", "Black • L", 1299, 799, "Heavyweight 320 GSM fleece-lined everyday hoodie.", false),
  makeSeedProduct(12, "lightweight-running-sneakers", "Lightweight Running Sneakers", "AeroStride", "fashion", "Footwear", "White/Grey • UK 8", 1999, 1199, "Breathable mesh upper with cushioned EVA sole for daily wear.", false),
  makeSeedProduct(13, "everyday-laptop-backpack-28l", "Everyday Laptop Backpack (28L)", "Wildcraft", "fashion", "Bags & Backpacks", "Charcoal Grey", 1499, 849, "Water-resistant 15.6-inch laptop backpack with padded straps.", false),

  makeSeedProduct(14, "insulated-stainless-steel-flask", "Insulated Stainless Steel Flask", "Milton", "home-kitchen", "Bottles & Flasks", "1000 ml", 799, 499, "Double-wall vacuum flask keeps water hot or cold for 24 hours.", true),
  makeSeedProduct(15, "ceramic-coffee-mug-set", "Ceramic Coffee Mug Set", "CraftHome", "home-kitchen", "Drinkware", "Set of 2", 499, 329, "Minimal matte ceramic mugs, microwave and dishwasher safe.", true),

  makeSeedProduct(16, "hydrating-aloe-vera-face-wash", "Hydrating Aloe Vera Face Wash", "Botanica", "personal-care", "Skincare", "150 ml", 249, 179, "Gentle sulphate-free daily cleanser for fresh, clear skin.", true),
  makeSeedProduct(17, "herbal-anti-dandruff-shampoo", "Herbal Anti-Dandruff Shampoo", "HerbPure", "personal-care", "Hair Care", "340 ml", 340, 249, "Nourishing tea-tree and rosemary formula for healthy scalp.", true),

  makeSeedProduct(18, "spiral-a4-notebooks-set-of-6", "Spiral A4 Notebooks (Set of 6)", "Classmate", "books", "Notebooks", "300 Pages Each", 660, 499, "Thick 70 GSM smooth paper with durable spiral binding.", true),
  makeSeedProduct(19, "atomic-habits-paperback", "Atomic Habits Paperback", "Random House", "books", "Self-Help", "English Edition", 499, 249, "Bestselling practical guide to building good habits and breaking bad ones.", true),

  makeSeedProduct(20, "anti-slip-yoga-exercise-mat", "Anti-Slip Yoga & Exercise Mat", "Boldfit", "sports-toys", "Fitness", "6mm • Teal", 899, 549, "High-density TPE exercise mat with carry strap.", false),
];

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
