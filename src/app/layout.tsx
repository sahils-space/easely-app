import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { appConfig } from "@/config/appConfig";
import { StoreProvider } from "@/context/StoreContext";
import { CustomerAuthGate } from "@/components/auth/CustomerAuthGate";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://easely.store"),
  alternates: {
    canonical: "/",
  },
  title: {
    default: `${appConfig.appName} — Shop Books, Electronics, Fashion & Daily Essentials`,
    template: `%s | ${appConfig.appName}`,
  },
  description: `${appConfig.appName}: Shop books, electronics, fashion & daily essentials from verified local & official brand stores across Jammu & Kashmir and India.`,
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    siteName: appConfig.appName,
    title: `${appConfig.appName} — Shop Books, Electronics, Fashion & Daily Essentials`,
    description: `${appConfig.appName}: Shop books, electronics, fashion & daily essentials from verified local & official brand stores across India.`,
    url: "https://easely.store",
    images: [
      {
        url: "/icons/icon-512.svg",
        width: 512,
        height: 512,
        alt: `${appConfig.appName} Logo`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${appConfig.appName} — Shop Books, Electronics, Fashion & Daily Essentials`,
    description: `${appConfig.appName}: Shop books, electronics, fashion & daily essentials from verified local & official brand stores.`,
    images: ["/icons/icon-512.svg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#00796B",
  width: "device-width",
  initialScale: 1,
};

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var t = localStorage.getItem('easely_theme_v1') || 'light';
    var isDark = t === 'dark' || (t === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (isDark) document.documentElement.classList.add('dark');
  } catch (e) {}
})();
`;

const ROOT_JSON_LD = [
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: appConfig.appName,
    url: "https://easely.store",
    logo: "https://easely.store/icons/icon-512.svg",
    contactPoint: {
      "@type": "ContactPoint",
      telephone: appConfig.supportPhone,
      contactType: "customer service",
      areaServed: "IN",
    },
  },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: appConfig.appName,
    url: "https://easely.store",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: "https://easely.store/search?q={search_term_string}",
      },
      "query-input": "required name=search_term_string",
    },
  },
];

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ROOT_JSON_LD) }}
        />
      </head>
      <body className={`${inter.className} min-h-screen bg-[#F7F8FA] text-[#111827] antialiased`}>
        <StoreProvider>
          <CustomerAuthGate>{children}</CustomerAuthGate>
        </StoreProvider>
      </body>
    </html>
  );
}
