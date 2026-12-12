import type { MetadataRoute } from "next";
import { getSettings } from "@/lib/settings";
import { isNoindex } from "@/lib/demo";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const { siteUrl } = getSettings();
  // 公開デモと、公開前の確認環境（NOINDEX=1）は全面的に巡回させない
  if (isNoindex()) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/community/settings", "/community/notifications"] }],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
