/**
 * Centralized Brand & App Configuration
 * -------------------------------------
 * Single source of truth for branding, contact info, commerce rules, and theme tokens.
 * Changing `appName` or any token here updates every header, footer, invoice,
 * page title, and PWA manifest automatically.
 */

export interface AppConfig {
  appName: string;
  shortName: string;
  tagline: string;
  logoUrl: string;
  supportPhone: string;
  supportWhatsApp: string;
  supportEmail: string;
  companyLegalName: string;
  companyAddress: string;
  gstNumber: string;
  currencySymbol: string;
  currencyCode: string;
  minOrderAmount: number;
  freeDeliveryThreshold: number;
  defaultDeliveryFee: number;
  defaultQuickEtaMinutes: number;
  sellerRegistrationFee: number;
  defaultCommissionPercent: number;
  theme: {
    primaryColor: string;       // Quick-commerce fresh green (#0C831F)
    primaryHoverColor: string;
    accentColor: string;        // Flipkart/Amazon trust blue (#2874F0)
    dealHighlightColor: string; // Deal amber/orange (#FF9900)
    surfaceColor: string;       // Crisp card surface (#FFFFFF)
    backgroundColor: string;    // Page background (#F4F6F8)
    borderColor: string;        // Hairline border (#E5E7EB)
    textPrimary: string;        // Primary ink (#111827)
    textSecondary: string;      // Secondary text (#6B7280)
  };
  adminDemoCredentials: {
    email: string;
    password: string;
  };
}

export const appConfig: AppConfig = {
  appName: "Easely",
  shortName: "Easely",
  tagline: "10-Min Essentials & Everything Else",
  logoUrl: "/icons/brand-mark.svg",
  supportPhone: "+91 98765 43210",
  supportWhatsApp: "919876543210",
  supportEmail: "support@easely.store",
  companyLegalName: "Easely Commerce Pvt. Ltd.",
  companyAddress: "Plot 42, Tech & Logistics Park, Srinagar-Baramulla Highway, 193121",
  gstNumber: "01AABCO1234M1Z5",
  currencySymbol: "₹",
  currencyCode: "INR",
  minOrderAmount: 99,
  freeDeliveryThreshold: 299,
  defaultDeliveryFee: 29,
  defaultQuickEtaMinutes: 15,
  sellerRegistrationFee: 500,
  defaultCommissionPercent: 5,
  theme: {
    primaryColor: "#0C831F",
    primaryHoverColor: "#096A19",
    accentColor: "#2874F0",
    dealHighlightColor: "#FF9900",
    surfaceColor: "#FFFFFF",
    backgroundColor: "#F4F6F8",
    borderColor: "#E5E7EB",
    textPrimary: "#111827",
    textSecondary: "#6B7280",
  },
  adminDemoCredentials: {
    email: "admin@easely.local",
    password: "admin123",
  },
};

export function formatPrice(amount: number): string {
  return `${appConfig.currencySymbol}${Math.round(amount).toLocaleString("en-IN")}`;
}
