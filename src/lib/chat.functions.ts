import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// Botnoi request/response shape is provisional until the user shares the real API example.
function extractReply(json: unknown): string | null {
  if (typeof json === "string") return json;
  if (!json || typeof json !== "object") return null;
  const o = json as Record<string, unknown>;
  for (const k of ["reply", "message", "text", "answer", "response", "data"]) {
    const v = o[k];
    if (typeof v === "string") return v;
    if (v && typeof v === "object") {
      const inner = extractReply(v);
      if (inner) return inner;
    }
    if (Array.isArray(v) && v.length > 0) {
      const inner = extractReply(v[0]);
      if (inner) return inner;
    }
  }
  return null;
}

export const chat = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ message: z.string().min(1).max(2000), userId: z.string().min(1).max(100) }).parse(d),
  )
  .handler(async ({ data }): Promise<{ reply: string } | { error: string }> => {
    const url = process.env["BOTNOI_API_URL"];
    const key = process.env["BOTNOI_API_KEY"];
    if (!url || !key) return { error: "not_configured" };
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify({ message: data.message, user_id: data.userId }),
      });
      if (!res.ok) {
        console.error("Botnoi error", res.status, await res.text());
        return { error: "upstream" };
      }
      const reply = extractReply(await res.json());
      return reply ? { reply } : { error: "empty" };
    } catch (e) {
      console.error("Botnoi fetch failed", e);
      return { error: "upstream" };
    }
  });
