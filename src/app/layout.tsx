import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { appConfig } from "@/config/appConfig";
import { StoreProvider } from "@/context/StoreContext";
import { CustomerAuthGate } from "@/components/auth/CustomerAuthGate";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    default: `${appConfig.appName} — ${appConfig.tagline}`,
    template: `%s | ${appConfig.appName}`,
  },
  description: `${appConfig.appName}: ${appConfig.tagline}. Fast dispatch across books, electronics, fashion, home & essentials.`,
  manifest: "/manifest.webmanifest",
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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className={`${inter.className} min-h-screen bg-[#F7F8FA] text-[#111827] antialiased`}>
        <StoreProvider>
          <CustomerAuthGate>{children}</CustomerAuthGate>
        </StoreProvider>
      </body>
    </html>
  );
}
