import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { Toaster } from "sonner";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { IntroScript, IntroSplash } from "@/components/brand-loader";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Dvaput – polovna odjeća", template: "%s · Dvaput" },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  // canonical se ne nasljeđuje: svaka javna stranica postavlja svoj (inače bi sve pokazivale na početnu)
  openGraph: { type: "website", siteName: SITE_NAME, locale: "bs_BA", images: "/opengraph-image" },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="bs" className={`${geistSans.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <IntroScript />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <IntroSplash />
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
        <Toaster position="bottom-center" toastOptions={{ className: "!rounded-none" }} />
      </body>
    </html>
  );
}
