import type { Metadata } from "next";
import { Archivo_Black, Inter } from "next/font/google";
import { Toaster } from "sonner";
import { Providers } from "./providers";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
// Free stand-in for the brand's Square721 BT; swap for the licensed files with next/font/local.
const display = Archivo_Black({ subsets: ["latin"], weight: "400", variable: "--font-display-face", display: "swap" });

export const metadata: Metadata = {
  title: { default: "theclutter admin", template: "%s · theclutter admin" },
  description: "Monitor and moderate the theclutter marketplace.",
  robots: { index: false, follow: false },
  icons: { icon: "/brand/logo-mark-green-512.png", apple: "/brand/logo-mark-lime-512.png" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-NG" className={`${inter.variable} ${display.variable}`}>
      <body>
        <Providers>{children}</Providers>
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}
