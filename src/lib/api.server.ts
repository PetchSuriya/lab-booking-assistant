// Helpers for the external HTTP API (/api/*). Server-only.
import type { z } from "zod";
import { HTTP_STATUS, type Fail } from "./booking.server";

export function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * Requires `Authorization: Bearer <BOOKING_API_KEY>` or `x-api-key: <BOOKING_API_KEY>`.
 * Returns an error Response to send back, or null when the caller is allowed.
 */
export function checkApiKey(request: Request): Response | null {
  const expected = process.env["BOOKING_API_KEY"];
  if (!expected)
    return json(
      { ok: false, error: "not_configured", message: "ยังไม่ได้ตั้งค่า BOOKING_API_KEY" },
      503,
    );
  const auth = request.headers.get("authorization") ?? "";
  const given = auth.toLowerCase().startsWith("bearer ")
    ? auth.slice(7).trim()
    : (request.headers.get("x-api-key") ?? "").trim();
  if (!given || !safeEqual(given, expected))
    return json({ ok: false, error: "unauthorized", message: "API key ไม่ถูกต้อง" }, 401);
  return null;
}

export async function readJson<T extends z.ZodTypeAny>(
  request: Request,
  schema: T,
): Promise<{ data: z.infer<T> } | { response: Response }> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { response: json({ ok: false, error: "invalid", message: "body ต้องเป็น JSON" }, 400) };
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success)
    return {
      response: json(
        {
          ok: false,
          error: "invalid",
          message: "ข้อมูลไม่ถูกต้อง",
          issues: parsed.error.issues.map((i) => ({ field: i.path.join("."), message: i.message })),
        },
        400,
      ),
    };
  return { data: parsed.data };
}

export function failResponse(f: Fail) {
  // Database error details stay in the server log, not in responses to external callers.
  const body =
    f.error === "db_error" ? { error: f.error, message: "เกิดข้อผิดพลาดของฐานข้อมูล" } : f;
  return json({ ok: false, ...body }, HTTP_STATUS[f.error]);
}
