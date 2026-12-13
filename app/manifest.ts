import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "HubFlow — Hub Operations",
    short_name: "HubFlow",
    description:
      "Hub Operations & Fleet Management System for daily deployments, returns, recoveries, vehicles, and EOD reports.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["window-controls-overlay", "standalone", "minimal-ui"],
    orientation: "any",
    background_color: "#F7F9FA",
    theme_color: "#166B5B",
    categories: ["business", "productivity", "logistics"],
    icons: [
      {
        src: "/icons/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Daily Operations",
        short_name: "Daily Ops",
        description: "Record deployments, returns, recoveries & exchanges",
        url: "/daily-operations",
        icons: [
          {
            src: "/icons/icon-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
        ],
      },
      {
        name: "Vehicle Management",
        short_name: "Vehicles",
        description: "View and manage hub fleet vehicles",
        url: "/vehicles",
        icons: [
          {
            src: "/icons/icon-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
        ],
      },
      {
        name: "EOD Report",
        short_name: "EOD Report",
        description: "Open daily End-of-Day operations & stock summary",
        url: "/eod-report",
        icons: [
          {
            src: "/icons/icon-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
        ],
      },
    ],
  };
}
