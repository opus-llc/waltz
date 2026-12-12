import "server-only";
import fs from "node:fs";
import path from "node:path";
import { withBase } from "@/lib/base-path";

/*
 * サイトのロゴとアイコン。public/brand/ に次のファイルを置いたサイトだけが使う（置かなければ waltz の既定のまま）。
 *   logo.png か logo.svg … ヘッダーとフッターのロゴ（サイト名は代替テキストになる）
 *   favicon.ico         … /favicon.ico
 *   icon.png            … ブラウザのタブ・検索結果のアイコン（512×512 など正方形）
 *   apple-touch-icon.png … iPhone のホーム画面（180×180）
 * 起動中にファイルは変わらないので、最初に一度だけ調べる。
 */

export type BrandImage = { src: string; width?: number; height?: number };
export type Brand = {
  logo: BrandImage | null;
  favicon: boolean;
  icon: string | null;
  appleIcon: string | null;
};

export const BRAND_DIR = path.join(process.cwd(), "public", "brand");

/** PNG の幅と高さ（IHDR）。PNG でなければ null */
export function pngSize(buf: Buffer): { width: number; height: number } | null {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (buf.length < 24 || !sig.every((b, i) => buf[i] === b)) return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

function readBrand(dir: string): Brand {
  const has = (f: string) => {
    try {
      return fs.statSync(path.join(dir, f)).isFile();
    } catch {
      return false;
    }
  };
  let logo: BrandImage | null = null;
  if (has("logo.svg")) logo = { src: withBase("/brand/logo.svg") };
  else if (has("logo.png")) {
    const size = pngSize(fs.readFileSync(path.join(dir, "logo.png")).subarray(0, 24));
    logo = { src: withBase("/brand/logo.png"), ...(size ?? {}) };
  }
  return {
    logo,
    favicon: has("favicon.ico"),
    icon: has("icon.png") ? withBase("/brand/icon.png") : null,
    appleIcon: has("apple-touch-icon.png") ? withBase("/brand/apple-touch-icon.png") : null,
  };
}

let cached: Brand | null = null;

export function getBrand(): Brand {
  if (!cached) cached = readBrand(BRAND_DIR);
  return cached;
}

/** テスト用: 任意のフォルダを読む */
export const readBrandFrom = readBrand;
