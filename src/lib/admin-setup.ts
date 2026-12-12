import "server-only";
import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

/**
 * 最初の管理者の登録。ADMIN_EMAIL と同じメールで登録した人を管理者にするが、メールの持ち主かどうかは確かめていない。
 * ADMIN_SETUP_TOKEN（合言葉）を設定すると、登録画面でそれも入れた人だけを管理者にする
 * （公開してから本人が登録するまでの間に、ADMIN_EMAIL を推測した第三者が先に登録して管理者になるのを防ぐ）
 */
export const MIN_SETUP_TOKEN_LENGTH = 16;

export function adminEmail(): string | undefined {
  return process.env.ADMIN_EMAIL?.trim().toLowerCase() || undefined;
}

function setupToken(): string | undefined {
  return process.env.ADMIN_SETUP_TOKEN?.trim() || undefined;
}

const digest = (v: string) => crypto.createHash("sha256").update(v).digest();

/** 合言葉の照合。未設定なら "unset"（従来どおり ADMIN_EMAIL だけで管理者にする） */
export function checkSetupToken(input: string): "unset" | "ok" | "wrong" | "misconfigured" {
  const expected = setupToken();
  if (!expected) return "unset";
  if (expected.length < MIN_SETUP_TOKEN_LENGTH) return "misconfigured";
  // 長さの違いで時間差が出ないよう、ハッシュどうしを比べる
  return crypto.timingSafeEqual(digest(input.trim()), digest(expected)) ? "ok" : "wrong";
}

/** 登録画面に合言葉の欄を出すか（合言葉が設定され、ADMIN_EMAIL の人がまだ登録していないときだけ） */
export function adminSetupPending(): boolean {
  const email = adminEmail();
  if (!setupToken() || !email) return false;
  return !db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.email, email)).get();
}
