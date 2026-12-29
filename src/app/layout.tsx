import type { Metadata, Viewport } from "next";
import "./fonts.css";
import "./globals.css";
import { theatreBand } from "@/components/Cloth";
import { ServiceWorker } from "@/components/ServiceWorker";
import { publicUrl } from "@/lib/server";
import { m } from "@/lib/text";
export const dynamic = "force-dynamic";
export const generateMetadata = (): Metadata => ({ metadataBase: new URL(publicUrl()), title: { default: m.meta.title, template: `%s. ${m.meta.site}` }, description: m.meta.description, applicationName: m.meta.site, appleWebApp: { capable: true, title: m.meta.site, statusBarStyle: "black-translucent" }, icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-180.png" }, openGraph: { title: m.meta.site, description: m.meta.description, siteName: m.meta.site, locale: "ka_GE", type: "website", images: [{ url: "/og.png", width: 1200, height: 630 }] }, twitter: { card: "summary_large_image" } });
export const viewport: Viewport = { themeColor: "#20327A", width: "device-width", initialScale: 1, viewportFit: "cover" };
export default function Root({ children }: { children: React.ReactNode }) { return <html lang={m.lang}><head><style dangerouslySetInnerHTML={{ __html: theatreBand() }} /></head><body>{children}<ServiceWorker /></body></html>; }
