import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { ToastProvider } from "@/components/ToastProvider";
import { Navbar } from "@/components/Navbar";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://quovra.chhatreshkhatri.com";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const viewport: Viewport = {
  themeColor: "#4f46e5",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Quovra | Discover. Discuss. Connect.",
    template: "%s · Quovra",
  },
  description:
    "Quovra is an AI-enhanced community platform where people ask questions, share knowledge, publish stories, express creativity, and connect through meaningful conversations.",
  applicationName: "Quovra",
  keywords: [
    "Quovra",
    "community Q&A",
    "discussions",
    "knowledge base",
    "AI-powered insights",
    "developer community",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Quovra | Discover. Discuss. Connect.",
    description:
      "A place for questions, ideas, stories, and perspectives — enhanced by AI.",
    url: SITE_URL,
    siteName: "Quovra",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Quovra | Discover. Discuss. Connect.",
    description:
      "A modern space to explore ideas, ask questions, share knowledge, and connect through meaningful conversations.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
  icons: {
    icon: "/icon.svg",
  },
};

const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Quovra",
  url: SITE_URL,
  description:
    "Quovra is an AI-enhanced community platform where people ask questions, share knowledge, publish stories, express creativity, and connect through meaningful conversations.",
  potentialAction: {
    "@type": "SearchAction",
    target: `${SITE_URL}/search?q={search_term_string}`,
    "query-input": "required name=search_term_string",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(localStorage.getItem('quovra-hero-dismissed')==='1'){document.documentElement.dataset.heroDismissed='1';}}catch(e){}",
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
        />
      </head>
      <body className="min-h-screen overflow-x-clip antialiased text-slate-900 pb-24 md:pb-0">
        <ToastProvider>
          <AuthProvider>
            <Navbar />
            {children}
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
