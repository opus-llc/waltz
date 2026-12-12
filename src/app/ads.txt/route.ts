import { adsenseClient, getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

/**
 * 広告の販売者の宣言（https://iabtechlab.com/ads-txt/）。AdSense のパブリッシャーIDが設定されているときだけ返す。
 * ads.txt はドメインの直下（https://example.com/ads.txt）で読まれるため、basePath 配下に置くときは前段で転送する（README）
 */
export function GET() {
  const client = adsenseClient(getSettings());
  if (!client) return new Response("Not Found\n", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  const pub = client.replace(/^ca-/, "");
  return new Response(`google.com, ${pub}, DIRECT, f08c47fec0942fa0\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
