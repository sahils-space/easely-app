import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { appConfig } from "@/config/appConfig";
import { StoreProvider } from "@/context/StoreContext";
import { Header } from "@/components/layout/Header";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { LocationModal } from "@/components/layout/LocationModal";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    default: `${appConfig.appName} — ${appConfig.tagline}`,
    template: `%s | ${appConfig.appName}`,
  },
  description: `${appConfig.appName}: ${appConfig.tagline}. Shop groceries in 15 minutes and explore electronics, fashion, books, home & more.`,
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: appConfig.theme.primaryColor,
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.className} min-h-screen bg-[#F4F6F8] text-[#111827] antialiased`}>
        <StoreProvider>
          <Header />
          <main className="min-h-[70vh]">{children}</main>
          <Footer />
          <MobileBottomNav />
          <CartDrawer />
          <LocationModal />
        </StoreProvider>
      </body>
    </html>
  );
}
