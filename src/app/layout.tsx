import type { Metadata, Viewport } from "next";
import { Noto_Sans_Bengali, Sora } from "next/font/google";
import { themeScript } from "@/lib/theme-script";
import "./globals.css";

const sora = Sora({ variable: "--font-sora", subsets: ["latin"] });
const bengali = Noto_Sans_Bengali({ variable: "--font-bengali", subsets: ["bengali"] });

export const metadata: Metadata = {
  title: { default: "SellFlow", template: "%s | SellFlow" },
  description: "Review night-time orders and reply to customers on Messenger, WhatsApp and Instagram.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#181b20" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sora.variable} ${bengali.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans">{children}</body>
    </html>
  );
}
