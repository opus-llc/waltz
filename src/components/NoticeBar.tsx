import { getSettings } from "@/lib/settings";

/**
 * 広告表記の帯（例: 当サイトはアフィリエイト広告を利用しています）。設定「広告表記」が空なら出さない。
 * ステルスマーケティングの告示の運用基準（冒頭に・小さすぎず・薄すぎない色で）に沿い、
 * 本文と同じ文字色（--fg）・13px で出す。背景 --soft との対比は 4.5:1 を大きく上回る
 */
export function NoticeBar() {
  const { noticeBar } = getSettings();
  if (!noticeBar) return null;
  return (
    <div role="note" aria-label="広告表記" className="border-b border-line bg-soft">
      <p className="mx-auto max-w-6xl px-4 py-1.5 text-[13px] leading-relaxed text-fg">{noticeBar}</p>
    </div>
  );
}
