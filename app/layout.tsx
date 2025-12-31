import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Sidebar } from "@/components/sidebar";
import { CommandBar } from "@/components/command-bar";
import { ErrorBoundary } from "@/components/error-boundary";
import { Toaster } from "sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Capsule",
    template: "%s | Capsule",
  },
  description: "A premium knowledge management app for capturing, organizing, and searching your thoughts, notes, and ideas.",
  keywords: ["knowledge management", "notes", "productivity", "personal knowledge base"],
  authors: [{ name: "Capsule" }],
  creator: "Capsule",
  metadataBase: new URL(process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"),
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    title: "Capsule",
    description: "A premium knowledge management app",
    siteName: "Capsule",
  },
  twitter: {
    card: "summary",
    title: "Capsule",
    description: "A premium knowledge management app",
  },
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
    apple: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ErrorBoundary>
          <div className="flex h-screen overflow-hidden">
            <Sidebar />
            <div className="flex flex-1 flex-col ml-64">
              <CommandBar />
              <main className="flex-1 overflow-y-auto bg-background">
                {children}
              </main>
            </div>
          </div>
        </ErrorBoundary>
        <Toaster position="top-right" />
      </body>
    </html>
  );
}
