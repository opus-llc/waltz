import "server-only";
import { cache } from "react";
import { db, schema } from "@/db";
import { isDemo } from "@/lib/demo";

export const DEFAULT_SETTINGS = {
  siteName: "waltz",
  tagline: "読む人が、話す人になる。",
  description: "オウンドメディアとコミュニティをひとつに。",
  accentColor: "#4f46e5",
  siteUrl: "http://localhost:3000",
  ga4Id: "",
  externalTagUrl: "",
  /** concerto のメディアのサイトID（計測タグの data-site の UUID）。入れると concerto の計測タグを全ページに入れる */
  concertoSiteId: "",
  concertoOrigin: "https://concerto.sonata-ai.app",
  /** "0" で会員コミュニティを閉じ、記事メディアとして動かす（会員登録は ADMIN_EMAIL だけ） */
  communityEnabled: "1",
  /** ヘッダー右上のボタン（本体サービスへの申込など）。URL が空なら出さない */
  headerCtaLabel: "",
  headerCtaUrl: "",
  /** Google タグマネージャーのコンテナID（GTM-XXXXXXX） */
  gtmId: "",
  /** 記事の中と末尾に出す CTA。JSON の [{ key, title, body, button, url }]。src/lib/cta.ts */
  ctaBlocks: "[]",
  /** PostHog（プロジェクトキーは公開してよい値）。送信先は本体サイトで中継しているなら /ingest など */
  posthogKey: "",
  posthogHost: "https://us.i.posthog.com",
  showPartnerLinks: "1",
  footerNote: "",
  /** Google AdSense のパブリッシャーID（ca-pub- と数字16桁）。入れると確認用の meta・広告の読み込み・/ads.txt を出す */
  adsenseClient: "",
  /** 公開側の全ページでヘッダーのすぐ下に出す広告表記（プレーンテキスト・200文字まで） */
  noticeBar: "",
  /** 画像の無い記事カバーの配色。「#濃い色:#明るい色」をカンマ区切りで1〜6組。空なら waltz の既定の6色（components/ArticleCover.tsx） */
  coverColors: "",
};

export type Settings = typeof DEFAULT_SETTINGS;
export type SettingKey = keyof Settings;

export const getSettings = cache((): Settings => {
  const rows = db.select().from(schema.settings).all();
  const s: Settings = { ...DEFAULT_SETTINGS };
  for (const r of rows) {
    if (r.key in s) s[r.key as SettingKey] = r.value;
  }
  if (process.env.SITE_URL) s.siteUrl = process.env.SITE_URL;
  s.siteUrl = s.siteUrl.replace(/\/$/, "");
  return s;
});

export const communityOn = (s: Settings) => s.communityEnabled !== "0";

const ADSENSE_CLIENT = /^ca-pub-\d{16}$/;

/** AdSense のパブリッシャーID。形式に合わない値とデモ環境では null（外部スクリプトも meta も出さない） */
export function adsenseClient(s: Settings): string | null {
  if (isDemo()) return null;
  return ADSENSE_CLIENT.test(s.adsenseClient) ? s.adsenseClient : null;
}

export function saveSettings(values: Partial<Settings>) {
  for (const [key, value] of Object.entries(values)) {
    if (!(key in DEFAULT_SETTINGS) || value === undefined) continue;
    db.insert(schema.settings)
      .values({ key, value })
      .onConflictDoUpdate({ target: schema.settings.key, set: { value } })
      .run();
  }
}

/** 記事カバーの色の組の数（components/ArticleCover.tsx の既定の配色と同じ数） */
export const COVER_SLOTS = 6;
const COVER_PAIR = /^#[0-9a-fA-F]{6}:#[0-9a-fA-F]{6}$/;

/** 「#濃い色:#明るい色,…」を読む。空・形式違い・7組以上は null（既定の配色のまま） */
export function parseCoverColors(value: string): [string, string][] | null {
  const items = value.split(",").map((v) => v.trim()).filter(Boolean);
  if (items.length === 0 || items.length > COVER_SLOTS || !items.every((v) => COVER_PAIR.test(v))) return null;
  return items.map((v) => v.toLowerCase().split(":") as [string, string]);
}

/** html 要素に載せる CSS 変数（--cover-0-a … --cover-5-b）。組が6より少なければ繰り返して埋める */
export function coverColorVars(value: string): Record<string, string> {
  const pairs = parseCoverColors(value);
  if (!pairs) return {};
  const vars: Record<string, string> = {};
  for (let i = 0; i < COVER_SLOTS; i++) {
    const [a, b] = pairs[i % pairs.length];
    vars[`--cover-${i}-a`] = a;
    vars[`--cover-${i}-b`] = b;
  }
  return vars;
}
