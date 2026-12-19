import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";

import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ToastProvider } from "@/components/ui/Toast";

import "@/styles/globals.css";

export const metadata: Metadata = {
  title: "NewsIntel — Global News Intelligence",
  description:
    "Verified, deduplicated, categorized global news. Fresh every 6 hours.",
  openGraph: {
    title: "NewsIntel",
    description: "Verified global news — fresh every 6 hours",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en">
        <head>
          <link rel="icon" href="/favicon.svg" />
        </head>

        <body className="min-h-screen flex flex-col bg-[#faf7f9] text-[#1f1720]">
          <ToastProvider>
            <Navbar />

            <main className="flex-1">
              {children}
            </main>

            <Footer />
          </ToastProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}