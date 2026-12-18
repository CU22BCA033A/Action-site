import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import { siteConfig } from "@config";
import { I18nProvider } from "@/components/i18n/i18n-provider";
import { PresenceBeat } from "@/components/layout/presence";
import { localeNames } from "@/lib/i18n/config";
import { getT } from "@/lib/i18n/server";
import { siteUrl } from "@/lib/site";
import { fontVariables } from "./fonts";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  return {
    metadataBase: new URL(siteUrl()),
    applicationName: siteConfig.brandName || undefined,
    manifest: "/manifest.webmanifest",
    formatDetection: { telephone: false, email: false, address: false },
    icons: {
      icon: [
        { url: "/brand/icon-32.png", sizes: "32x32", type: "image/png" },
        { url: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
        { url: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
      ],
      apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#06060c",
};

const BOOT = `(function(){var d=document.documentElement;d.classList.add("fx");try{if(sessionStorage.getItem("intro-seen")||matchMedia("(prefers-reduced-motion: reduce)").matches||navigator.webdriver)d.classList.add("no-intro")}catch(e){d.classList.add("no-intro")}})()`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { locale, dict } = await getT();
  const theme = (await cookies()).get("theme")?.value === "light" ? "light" : "dark";
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang={localeNames[locale].htmlLang} data-theme={theme} className={fontVariables} suppressHydrationWarning>
      <head>
        {/* Before first paint: arm the scroll reveals, and skip the intro for
            returning visitors, reduced motion and automated browsers. */}
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: BOOT }} />
      </head>
      <body className="min-h-dvh antialiased">
        <I18nProvider locale={locale} dict={dict}>
          {children}
        </I18nProvider>
        <PresenceBeat />
      </body>
    </html>
  );
}
