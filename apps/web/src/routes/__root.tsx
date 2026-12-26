import googleSansFlexLatin from "@fontsource-variable/google-sans-flex/files/google-sans-flex-latin-wght-normal.woff2?url";
import { type QueryClient, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRouteWithContext,
  useLocation,
} from "@tanstack/react-router";
import { type ReactNode, useEffect } from "react";

import { AppNav } from "@/components/layout/app-nav";
import { ToastProvider } from "@/components/ui/toast";
import { CosmoArtistProvider } from "@/features/artist/cosmo-artist-provider";
import { FilterDataProvider } from "@/features/filters/filter-data-provider";
import { ObjektHoverCard } from "@/features/objekt/objekt-hover-card";
import { pageText } from "@/features/og/page-text";
import { ogImage } from "@/features/og/target";
import { ProfileHoverCard } from "@/features/profile/profile-hover-card";
import { currentUserOptions } from "@/features/user/queries";
import { startOverflowGuard } from "@/lib/dev-overflow-guard";
import { setErrorUser } from "@/lib/error-tracking";
import { ErrorTrackingMeta } from "@/lib/error-tracking-meta";
import { errorTrackingOptions } from "@/lib/functions/error-tracking";
import { pageTitle, socialMeta } from "@/lib/meta";
import { orpc } from "@/lib/orpc";
import { SITE_NAME, THEME_COLORS } from "@/lib/utils";
import { m } from "@/paraglide/messages";
import { getLocale } from "@/paraglide/runtime";
import { LEGACY_CONFIG_KEY, LEGACY_THEME_KEY } from "@/stores/legacy-storage";
import { SETTINGS_STORAGE_KEY, useApplySettings } from "@/stores/settings";

import appCss from "@/styles/app.css?url";

export interface RouterContext {
  queryClient: QueryClient;
}

const applySettingsScript = `(function(){try{var s=JSON.parse(localStorage.getItem(${JSON.stringify(
  SETTINGS_STORAGE_KEY,
)})||"{}").state;if(!s){var t=localStorage.getItem(${JSON.stringify(
  LEGACY_THEME_KEY,
)});s={theme:t==="dark"?"Dark":t==="light"?"Light":"System",wide:JSON.parse(localStorage.getItem(${JSON.stringify(
  LEGACY_CONFIG_KEY,
)})||"{}").state?.wide};}var d=document.documentElement,k=s.theme==="Dark"||(s.theme!=="Light"&&matchMedia("(prefers-color-scheme: dark)").matches),c=document.querySelector('meta[name="theme-color"]');d.classList.toggle("dark",k);if(c)c.setAttribute("content",k?${JSON.stringify(
  THEME_COLORS.dark,
)}:${JSON.stringify(THEME_COLORS.light)});if(s.wide)d.dataset.wide="true";}catch(e){}})();`;

const KEYWORDS = [
  "lunar",
  "kpop",
  "modhaus",
  "모드하우스",
  "cosmo",
  "objekt",
  "tripleS",
  "idntt",
  "트리플에스",
  "artms",
  "artemis",
  "아르테미스",
  "아르테미스 스트래티지",
  "odd eye circle",
  "오드아이써클",
  "loona",
  "이달의 소녀",
];

export const Route = createRootRouteWithContext<RouterContext>()({
  loader: async ({ context: { queryClient } }) => {
    await queryClient.query(errorTrackingOptions).catch(() => null);
    await Promise.all([
      queryClient.query({ ...orpc.config.getArtists.queryOptions(), staleTime: "static" }),
      queryClient.query({ ...orpc.config.getSelectedArtists.queryOptions(), staleTime: "static" }),
      queryClient.query({ ...orpc.config.getFilterData.queryOptions(), staleTime: "static" }),
      queryClient.query({ ...currentUserOptions, staleTime: "static" }),
    ]);
  },
  head: ({ matches }) => {
    const { url, ...size } = ogImage({ kind: "page", page: "home" });
    // a page's tags replace these by name, and a tag left out there can't take one back from here
    const sizeMayBeUnknown = matches.some((match) => match.staticData.previewSizeMayBeUnknown);
    const meta = [
      { charSet: "utf-8" },
      { title: pageTitle() },
      { name: "description", content: m.home_meta_description() },
      { name: "application-name", content: SITE_NAME },
      { property: "og:type", content: "website" },
      ...socialMeta({
        ...pageText("home"),
        image: sizeMayBeUnknown ? { url } : { url, ...size },
      }),
      { name: "keywords", content: KEYWORDS.join(",") },
      { name: "referrer", content: "origin-when-cross-origin" },
      { name: "format-detection", content: "telephone=no" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: SITE_NAME },
      { name: "apple-mobile-web-app-status-bar-style", content: "default" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      // one only: React collapses two <meta name="theme-color"> into the last
      { name: "theme-color", content: THEME_COLORS.dark },
      { name: "color-scheme", content: "light dark" },
    ];

    return {
      meta,
      links: [
        {
          rel: "stylesheet",
          href: appCss,
        },
        { rel: "manifest", href: "/site.webmanifest" },
        { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
        { rel: "icon", href: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
        { rel: "icon", href: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
        { rel: "icon", href: "/favicon.ico" },
        { rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
      ],
    };
  },
  shellComponent: RootDocument,
  component: RootComponent,
});

function OverflowGuard() {
  const pathname = useLocation({ select: (s) => s.pathname });

  useEffect(() => startOverflowGuard(() => pathname), [pathname]);

  return null;
}

function ErrorUser() {
  const userId = useQuery(currentUserOptions).data?.user.id ?? null;

  useEffect(() => setErrorUser(userId), [userId]);

  return null;
}

function RootComponent() {
  useApplySettings();

  return (
    <ToastProvider position="bottom-right">
      <CosmoArtistProvider>
        <FilterDataProvider>
          <div className="flex min-h-svh flex-col">
            <AppNav />
            <div className="flex flex-1 flex-col overflow-x-clip">
              <Outlet />
            </div>
          </div>
        </FilterDataProvider>
      </CosmoArtistProvider>
      <ProfileHoverCard />
      <ObjektHoverCard />
      <ErrorUser />
      {import.meta.env.DEV && <OverflowGuard />}
    </ToastProvider>
  );
}

function RootDocument({ children }: { children: ReactNode }) {
  const errorTracking = useQueryClient().getQueryData(errorTrackingOptions.queryKey) ?? null;

  return (
    <html lang={getLocale()} dir="ltr" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://imagedelivery.net" />
        <link rel="preconnect" href="https://resources.cosmo.fans" />
        <link rel="preconnect" href="https://static.cosmo.fans" />
        <link rel="preconnect" href="https://media.objekt.top" />
        <link
          rel="preload"
          href={googleSansFlexLatin}
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <script dangerouslySetInnerHTML={{ __html: applySettingsScript }} />
        <ErrorTrackingMeta config={errorTracking} />
        <HeadContent />
      </head>
      <body className="text-foreground font-sans antialiased">
        {children}
        <Scripts />
      </body>
    </html>
  );
}
