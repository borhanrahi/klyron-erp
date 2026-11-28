import type { Metadata } from "next";
import { IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const plex = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-mono",
  display: "swap",
});

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8001/api/v1").replace(/\/api\/v1\/?$/, "");

export const metadata: Metadata = {
  title: {
    default: "Klyron ERP",
    template: "%s · Klyron ERP",
  },
  description: "One workspace for finance, sales, inventory, HR and operations.",
  applicationName: "Klyron ERP",
  robots: { index: false, follow: false },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${plex.variable} ${plexMono.variable}`} suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#f5f3ef" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#111110" media="(prefers-color-scheme: dark)" />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/site.webmanifest" />
        <link rel="preconnect" href={API_BASE} />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var t=null,a=null;try{t=localStorage.getItem("klyron-theme");a=localStorage.getItem("klyron-accent")}catch(e){}document.documentElement.classList.toggle("dark",t==="dark");if(a&&/^#[0-9a-f]{6}$/i.test(a)){var r=document.documentElement.style;r.setProperty("--color-primary",t==="dark"?"color-mix(in srgb, "+a+" 58%, white)":a);r.setProperty("--color-ring",t==="dark"?"color-mix(in srgb, "+a+" 58%, white)":a)}})()`,
          }}
        />
      </head>
      <body suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
