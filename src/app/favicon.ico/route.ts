import fs from "node:fs";
import path from "node:path";
import { BRAND_DIR, getBrand } from "@/lib/brand";

export const dynamic = "force-dynamic";

/**
 * /favicon.ico。public/brand/favicon.ico があればそれを、無ければ waltz の既定（public/waltz-favicon.ico）を返す。
 * 以前は src/app/favicon.ico（Next.js のファイル規約）だったが、サイトごとに差し替えられるよう route にした。
 */
export function GET() {
  const file = getBrand().favicon
    ? path.join(BRAND_DIR, "favicon.ico")
    : path.join(process.cwd(), "public", "waltz-favicon.ico");
  const body = fs.readFileSync(file);
  return new Response(new Uint8Array(body), {
    headers: { "Content-Type": "image/x-icon", "Cache-Control": "public, max-age=86400" },
  });
}
