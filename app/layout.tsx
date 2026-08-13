import type { Metadata, Viewport } from "next";
import { DM_Sans, Playfair_Display } from "next/font/google";
import "./globals.css";
import "./brand.css";
import "./forms.css";

const sans = DM_Sans({ variable: "--font-sans", subsets: ["latin"] });
const serif = Playfair_Display({ variable: "--font-serif", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "TaskHaven — A quiet place for what matters", template: "%s · TaskHaven" },
  description: "A personal space to plan, focus, and make progress.",
  applicationName: "TaskHaven",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/favicon.svg", shortcut: "/favicon.svg" },
  openGraph: {
    title: "TaskHaven — A quiet place for what matters",
    description: "A personal space to plan, focus, and make progress.",
    type: "website",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "TaskHaven — A quiet place for what matters" }],
  },
  twitter: { card: "summary_large_image", images: ["/og.png"] },
};

export const viewport: Viewport = { themeColor: "#f4f0e8", colorScheme: "light" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body className={`${sans.variable} ${serif.variable}`}>{children}</body></html>;
}
