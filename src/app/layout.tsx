import type { Metadata, Viewport } from "next";
import { Noto_Sans_Bengali, Sora } from "next/font/google";
import "./globals.css";

const sora = Sora({ variable: "--font-sora", subsets: ["latin"] });
const bengali = Noto_Sans_Bengali({ variable: "--font-bengali", subsets: ["bengali"] });

export const metadata: Metadata = {
  title: { default: "SellFlow", template: "%s | SellFlow" },
  description: "Review night-time Messenger orders and reply to customers.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#101010" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sora.variable} ${bengali.variable} antialiased`}>
      <body className="font-sans">{children}</body>
    </html>
  );
}
