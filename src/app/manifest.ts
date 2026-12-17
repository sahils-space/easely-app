import type { MetadataRoute } from "next";
import { appConfig } from "@/config/appConfig";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: appConfig.appName,
    short_name: appConfig.shortName,
    description: `${appConfig.appName} — ${appConfig.tagline}. Shop verified local & official stores across India.`,
    start_url: "/",
    display: "standalone",
    background_color: "#F7F8FA",
    theme_color: "#00796B",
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
