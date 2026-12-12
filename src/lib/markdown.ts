import { Marked } from "marked";
import sanitizeHtml from "sanitize-html";
import { withBase } from "./base-path";

export type TocItem = { id: string; text: string; level: number };

function slugifyHeading(text: string, used: Map<string, number>) {
  const base =
    text
      .toLowerCase()
      .replace(/<[^>]+>/g, "")
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-+|-+$/g, "") || "section";
  const n = used.get(base) ?? 0;
  used.set(base, n + 1);
  return n === 0 ? base : `${base}-${n}`;
}

export function renderMarkdown(md: string): { html: string; toc: TocItem[] } {
  const toc: TocItem[] = [];
  const used = new Map<string, number>();
  const marked = new Marked({ gfm: true, breaks: false });
  marked.use({
    renderer: {
      heading({ tokens, depth }) {
        const inner = this.parser.parseInline(tokens);
        const plain = inner.replace(/<[^>]+>/g, "");
        const id = slugifyHeading(plain, used);
        if (depth === 2 || depth === 3) toc.push({ id, text: plain, level: depth });
        return `<h${depth} id="${id}">${inner}</h${depth}>\n`;
      },
    },
  });
  const raw = marked.parse(md, { async: false }) as string;
  const html = sanitizeHtml(raw, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img", "h1", "h2", "h3", "h4", "figure", "figcaption", "del"]),
    allowedAttributes: {
      a: ["href", "title", "target", "rel"],
      img: ["src", "alt", "title", "width", "height", "loading"],
      h1: ["id"], h2: ["id"], h3: ["id"], h4: ["id"],
      code: ["class"], th: ["align"], td: ["align"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesByTag: { img: ["http", "https"] },
    allowedSchemesAppliedToAttributes: ["href", "src", "cite"],
    allowProtocolRelative: false,
    transformTags: {
      img: (tagName, attribs) => ({
        tagName,
        attribs: { ...attribs, src: attribs.src?.startsWith("/uploads/") ? withBase(attribs.src) : attribs.src, loading: "lazy" },
      }),
      a: (tagName, attribs) => {
        const external = /^https?:\/\//.test(attribs.href ?? "");
        // ASP（アフィリエイト）の広告リンクは、検索エンジンに広告と伝える（Google の決まり: rel="sponsored"）
        if (external && isAffiliateUrl(attribs.href ?? "")) {
          return { tagName, attribs: { ...attribs, target: "_blank", rel: "sponsored nofollow noopener noreferrer" } };
        }
        // サイト内の絶対パス（/articles/... など）はサブディレクトリ設置時の接頭辞を付ける
        const href = attribs.href?.startsWith("/") ? withBase(attribs.href) : attribs.href;
        return {
          tagName,
          attribs: external ? { ...attribs, target: "_blank", rel: "noopener noreferrer" } : { ...attribs, ...(href ? { href } : {}) },
        };
      },
    },
  });
  return { html, toc };
}

/** 主な ASP（アフィリエイトの配信元）の広告リンクか。本文中の直リンクに sponsored を付けるために使う */
const AFFILIATE_HOST = /(^|\.)(a8\.net|afi-b\.com|accesstrade\.net|valuecommerce\.com|valuecommerce\.ne\.jp|moshimo\.com|felmat\.net|rentracks\.jp|tcs-asp\.net|smart-c\.jp)$/i;
export function isAffiliateUrl(href: string): boolean {
  try {
    return AFFILIATE_HOST.test(new URL(href).hostname);
  } catch {
    return false;
  }
}

/** 本文から抜粋を作る（抜粋が未入力のとき用） */
export function plainExcerpt(md: string, length = 120): string {
  const text = md
    .replace(/```[\s\S]*?```/g, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`~|-]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > length ? `${text.slice(0, length)}…` : text;
}
