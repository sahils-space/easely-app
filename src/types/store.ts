import type { DeliveryReason, DeliveryType } from "@/lib/deliveryFee";
import type { CodRules } from "@/lib/codRules";

export type CategorySlug =
  | "groceries"
  | "electronics"
  | "fashion"
  | "books"
  | "home-kitchen"
  | "personal-care"
  | "snacks-drinks"
  | "sports-toys";

export interface Category {
  id: string;
  slug: CategorySlug;
  name: string;
  shortName: string;
  icon: string;
  color: string;
  subcategories: string[];
  quickDeliveryEligible: boolean;
}

export interface ProductVariant {
  id: string;
  label: string;
  price: number;
  mrp: number;
  stock: number;
  sku?: string;
}

export interface ProductReview {
  id: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export type SellerStatus =
  | "payment_required"
  | "pending"
  | "active"
  | "blocked"
  | "rejected";

export interface Seller {
  id: string;
  storeName: string;
  ownerName: string;
  phone: string;
  email: string;
  district: string;
  pincode: string;
  primaryCategory: CategorySlug;
  status: SellerStatus;
  isOfficialVerified: boolean;
  registrationFeePaid: boolean;
  registrationFeeAmount: number;
  feePaymentMethod?: "UPI" | "QR" | "ONLINE";
  feeTransactionRef?: string;
  feePaidAt?: string;
  blockReason?: string;
  warnings: string[];
  customCommissionPct?: number;
  rating: number;
  fulfillmentRate: number;
  joinedAt: string;
  // Pro Store Customization & Operational Controls
  logoUrl?: string;
  bannerUrl?: string;
  bio?: string;
  pickupAddress?: string;
  isPaused?: boolean;
  dispatchTime?: "Same Day" | "24 Hrs" | "48 Hrs";
  upiId?: string;
  bankAccount?: string;
  ifscCode?: string;
  orderNotificationEmail?: string;
  payoutDetails?: {
    upiId?: string;
    bankAccount?: string;
    ifscCode?: string;
    updatedAt?: string;
  };
  // Admin Overrides & Seller Shop Customization
  customShippingFee?: number | null;
  pinnedToHomepage?: boolean;
  adminNotes?: string;
  shopAccentColor?: string;
  pinnedProductIds?: string[];
  shopAnnouncement?: string;
  shopAnnouncementEnabled?: boolean;
  dispatchCutoffTime?: string;
  pauseMessage?: string;
  defaultReturnPolicy?: "3-Day Replacement" | "7-Day Return" | "Non-Returnable";
  gstin?: string;
  invoiceThankYouNote?: string;
}

export interface CommissionConfig {
  globalDefaultPct: number;
  categoryRates: Record<CategorySlug, number>;
}

export interface PayoutLedgerEntry {
  id: string;
  orderId: string;
  sellerId: string;
  sellerName: string;
  grossAmount: number;
  commissionPct: number;
  platformCommission: number;
  deliveryFee: number;
  netSellerPayout: number;
  status: "Pending" | "Settled";
  transactionRef?: string;
  settledAt?: string;
  createdAt: string;
}

export type ReportReason =
  | "Fake/Counterfeit"
  | "Wrong Price"
  | "Damaged/Expired"
  | "Misbehavior";

export type ReportStatus = "Open" | "Under Review" | "Dismissed" | "Actioned";

export interface ProductReport {
  id: string;
  productId: string;
  productTitle: string;
  sellerId: string;
  sellerName: string;
  reason: ReportReason;
  notes: string;
  reporterName: string;
  status: ReportStatus;
  resolutionNote?: string;
  createdAt: string;
}

export interface Product {
  id: string;
  slug: string;
  sellerId: string;
  title: string;
  brand: string;
  categorySlug: CategorySlug;
  subcategory: string;
  description: string;
  highlights: string[];
  specs: Record<string, string>;
  images: string[];
  variants: ProductVariant[];
  rating: number;
  reviewCount: number;
  reviews: ProductReview[];
  tags: string[]; // e.g., "trending", "best-seller", "flash-deal", "under-199", "top-rated"
  quickDelivery: boolean;
  isActive: boolean;
  returnPolicy?: "3-Day Replacement" | "7-Day Return" | "Non-Returnable";
  deliveryType?: DeliveryType;
  createdAt: string;
}

export interface DeliveryZone {
  id: string;
  pincode: string;
  town: string;
  district: string;
  state: string;
  deliveryType: "quick" | "standard";
  etaText: string;
  deliveryFee: number;
  freeAbove: number;
  codEnabled: boolean;
  isServiceable: boolean;
}

export interface Address {
  id: string;
  fullName: string;
  phone: string;
  altPhone?: string;
  houseFlat: string;
  streetArea: string;
  landmark?: string;
  town: string;
  district: string;
  pincode: string;
  type: "Home" | "Work" | "Other";
  isDefault?: boolean;
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discountType: "flat" | "percent";
  discountValue: number;
  minOrder: number;
  maxDiscount?: number;
  isActive: boolean;
  sellerId?: string;
  categorySlug?: CategorySlug;
  maxUses?: number;
  usedCount?: number;
  expiresAt?: string;
}

export interface HeroBanner {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  ctaText: string;
  ctaLink: string;
  bgGradient: string;
  isActive: boolean;
}

export interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
}

export type OrderStatus =
  | "Pending Payment"
  | "Pending"
  | "Confirmed"
  | "Packed"
  | "Ready to Ship"
  | "Dispatched"
  | "Shipped"
  | "Out for Delivery"
  | "Delivered"
  | "Cancelled"
  | "Returned";

export type PaymentMethod = "COD" | "UPI" | "CARD";

export interface OrderItemSnapshot {
  productId: string;
  sellerId: string;
  slug: string;
  title: string;
  brand: string;
  variantId: string;
  variantLabel: string;
  image: string;
  price: number;
  mrp: number;
  quantity: number;
}

export interface OrderTimelineStep {
  status: OrderStatus;
  timestamp: string;
  note: string;
}

export interface Order {
  id: string;
  customerId: string;
  customerUserId?: string;
  customerEmail?: string;
  customerName: string;
  customerPhone: string;
  address: Address;
  items: OrderItemSnapshot[];
  subtotal: number;
  productDiscount: number;
  couponCode?: string;
  couponDiscount: number;
  deliveryFee: number;
  deliveryReason?: DeliveryReason;
  codHandlingFee?: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: "Paid" | "Pending";
  status: OrderStatus;
  etaText: string;
  deliverySlot: string;
  createdAt: string;
  timeline: OrderTimelineStep[];
  sellerId?: string;
  courierName?: string;
  trackingId?: string;
  trackingUrl?: string;
  referralSource?: string;
  gatewayOrderId?: string;
  gatewayPaymentId?: string;
  emailNotifiedAt?: string;
  emailError?: string;
}

export type ComplaintIssueType =
  | "Damaged"
  | "Wrong Item"
  | "Delivery Delay"
  | "Refund"
  | "Other";

export type ComplaintStatus = "Open" | "In Review" | "Resolved";

export interface OrderComplaint {
  id: string;
  orderId: string;
  sellerId: string;
  sellerName: string;
  customerEmail: string;
  customerName: string;
  issueType: ComplaintIssueType;
  message: string;
  imageUrl?: string;
  status: ComplaintStatus;
  reply?: string;
  createdAt: string;
}

export interface CustomerProfile {
  id: string;
  name: string;
  phone: string;
  email: string;
  avatarUrl?: string;
  isLoggedIn: boolean;
  addresses: Address[];
  wishlist: string[];
  recentlyViewed: string[];
  recentSearches: string[];
}

export interface CustomerAccountVault {
  name: string;
  phone: string;
  email: string;
  addresses: Address[];
  wishlist: string[];
  recentlyViewed: string[];
  recentSearches: string[];
  cart: CartItem[];
}

export interface PlatformSettings {
  appName: string;
  tagline: string;
  supportPhone: string;
  supportWhatsApp: string;
  primaryColor: string;
  announcementText: string;
  announcementEnabled: boolean;
  sellerRegistrationFee: number;
  defaultCommissionPercent: number;
  shippingFeePerOrder: number;
  defaultDeliveryFee?: number;
  freeDeliveryAbove?: number;
  freeDeliveryPincodes?: string[];
  minOrderAmount: number;
  showFlashDeals: boolean;
  showOfficialStores: boolean;
  groceriesEnabled?: boolean;
  codRules?: CodRules;
  autoApproveVerifiedVideos?: boolean;
  boostPlans?: Array<{ days: number; fee: number }>;
}

export interface FlashSaleItem {
  id: string;
  productId: string;
  flashPrice: number;
  startTime: string;
  endTime: string;
  maxQuantity?: number | null;
  soldCount: number;
  isActive: boolean;
  createdAt: string;
}

export interface ProductQuestion {
  id: string;
  productId: string;
  productTitle: string;
  sellerId: string;
  customerEmail: string;
  customerName: string;
  question: string;
  answer?: string;
  answeredBy?: string;
  answeredAt?: string;
  createdAt: string;
}

export type BoostStatus = "pending" | "live" | "rejected" | "expired";

export interface FeaturedBoost {
  id: string;
  sellerId: string;
  sellerName: string;
  targetType: "product" | "video";
  targetId: string;
  targetTitle: string;
  durationDays: number;
  feeAmount: number;
  paymentId?: string;
  status: BoostStatus;
  createdAt: string;
  approvedAt?: string;
  expiresAt?: string;
}

export type VideoSourceType = "upload" | "youtube_shorts" | "direct_url";
export type VideoAdStatus = "pending" | "approved" | "rejected" | "paused";

export interface VideoAd {
  id: string;
  sellerId: string;
  sellerSlug: string;
  sellerName: string;
  sellerVerified?: boolean;
  title: string;
  videoUrl: string;
  thumbnailUrl?: string;
  sourceType: VideoSourceType;
  linkedProductIds: string[];
  status: VideoAdStatus;
  isFeatured: boolean;
  views: number;
  productClicks: number;
  createdAt: string;
}

export interface StoreSnapshot {
  products: Product[];
  categories: Category[];
  zones: DeliveryZone[];
  coupons: Coupon[];
  banners: HeroBanner[];
  orders: Order[];
  sellers: Seller[];
  commissionConfig: CommissionConfig;
  payoutLedger: PayoutLedgerEntry[];
  reports: ProductReport[];
  customer: CustomerProfile;
  selectedZoneId: string;
  platformSettings?: PlatformSettings;
}
