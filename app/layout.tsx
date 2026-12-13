import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { PwaProvider } from "@/components/pwa/PwaProvider";
import { ToastProvider } from "@/components/ui/ToastProvider";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#166B5B",
  colorScheme: "light",
};

export const metadata: Metadata = {
  applicationName: "HubFlow",
  title: {
    default: "HubFlow | Hub Operations",
    template: "%s | HubFlow",
  },
  description: "Hub Operations & Fleet Management System",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "HubFlow",
    statusBarStyle: "default",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <ToastProvider>
          <PwaProvider>{children}</PwaProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
