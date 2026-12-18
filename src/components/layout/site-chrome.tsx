import { siteConfig } from "@config";
import { BackToTop } from "@/components/fx/back-to-top";
import { CommandPalette } from "@/components/fx/command-palette";
import { Cursor } from "@/components/fx/cursor";
import { FxBoot } from "@/components/fx/fx-boot";
import { Preloader } from "@/components/fx/preloader";
import { AmbientBackground } from "@/components/layout/ambient-background";
import { CookieConsent } from "@/components/layout/cookie-consent";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { SkipLink } from "@/components/layout/skip-link";

/**
 * Header, footer and page helpers for every public page, including the 404
 * page, with the portfolio-site effects: intro, starfield, scroll reveals,
 * custom cursor, quick search and back-to-top.
 */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate flex min-h-dvh flex-col">
      <Preloader brand={siteConfig.brandName} />
      <AmbientBackground />
      <SkipLink />
      <SiteHeader brand={siteConfig.brandName} />
      <main id="main" tabIndex={-1} className="flex-1 pb-24 outline-none">
        {children}
      </main>
      <SiteFooter />
      <CookieConsent />
      <BackToTop />
      <CommandPalette />
      <Cursor />
      <FxBoot />
    </div>
  );
}
