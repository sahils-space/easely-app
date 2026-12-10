import type { MetadataRoute } from "next";
import { appConfig } from "@/config/appConfig";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${appConfig.appName} — ${appConfig.tagline}`,
    short_name: appConfig.shortName,
    description: `${appConfig.appName}: ${appConfig.tagline}. Quick 15-minute groceries and deep catalog shopping.`,
    start_url: "/",
    display: "standalone",
    background_color: appConfig.theme.backgroundColor,
    theme_color: appConfig.theme.primaryColor,
    orientation: "portrait",
    icons: [
      {
        src: "/icons/icon-192.svg",
        sizes: "192x192",
        type: "image/svg+xml",
      },
      {
        src: "/icons/icon-512.svg",
        sizes: "512x512",
        type: "image/svg+xml",
      },
    ],
  };
}
