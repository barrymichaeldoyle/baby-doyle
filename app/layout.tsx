import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-nunito",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const title = "Baby Doyle 💙";
const description = "Guess the day and time Baby Doyle will arrive. Due 9 September 2026.";

export const metadata: Metadata = {
  // Base URL for resolving the auto-generated OG/Twitter image to an absolute
  // URL. Set NEXT_PUBLIC_SITE_URL to your production URL when you deploy.
  metadataBase: new URL(siteUrl),
  title,
  description,
  // A private family app; keep it out of search results. Link previews (OG /
  // Twitter) still work. Flip to index: true if you want it discoverable.
  robots: { index: false, follow: false },
  openGraph: {
    title,
    description,
    type: "website",
    locale: "en_ZA",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

export const viewport: Viewport = {
  themeColor: "#93c5fd",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${nunito.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
