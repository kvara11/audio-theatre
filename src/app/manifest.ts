import type { MetadataRoute } from "next";
import { m } from "@/lib/text";
export default function manifest(): MetadataRoute.Manifest { return { name: m.meta.site, short_name: m.meta.site, description: m.meta.description, lang: "ka", start_url: "/", scope: "/", display: "standalone", background_color: "#0C1438", theme_color: "#20327A", icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" }, { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }] }; }
