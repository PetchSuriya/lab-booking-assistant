import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { chat } from "../lib/chat.functions";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ผู้ช่วยจองห้องแล็บ" },
      { name: "description", content: "แชทกับผู้ช่วยจองห้องแล็บ" },
      { property: "og:title", content: "ผู้ช่วยจองห้องแล็บ" },
      { property: "og:description", content: "แชทกับผู้ช่วยจองห้องแล็บ" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

type Msg = { role: "user" | "bot" | "error"; text: string };

function getUserId() {
  let id = localStorage.getItem("chat_user_id");
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem("chat_user_id", id);
  }
  return id;
}

function Index() {
  const send = useServerFn(chat);
  const [msgs, setMsgs] = useState<Msg[]>([
    { role: "bot", text: "สวัสดีครับ ต้องการจองห้องแล็บวันไหน เวลาเท่าไหร่ บอกได้เลยครับ" },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, loading]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    setMsgs((m) => [...m, { role: "user", text }]);
    setLoading(true);
    try {
      const r = await send({ data: { message: text, userId: getUserId() } });
      setMsgs((m) => [
        ...m,
        "reply" in r
          ? { role: "bot", text: r.reply }
          : { role: "error", text: "ขออภัย ตอนนี้ระบบตอบกลับไม่ได้ ลองใหม่อีกครั้งนะครับ" },
      ]);
    } catch {
      setMsgs((m) => [...m, { role: "error", text: "เชื่อมต่อไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่" }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-muted sm:p-6">
      <div className="flex h-dvh w-full max-w-xl flex-col overflow-hidden bg-background sm:h-[80vh] sm:rounded-2xl sm:border sm:shadow-lg">
        <header className="border-b px-5 py-4">
          <h1 className="text-lg font-semibold">ผู้ช่วยจองห้องแล็บ</h1>
        </header>
        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-5">
          {msgs.map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm leading-relaxed ${
                  m.role === "user"
                    ? "rounded-br-sm bg-primary text-primary-foreground"
                    : m.role === "error"
                      ? "rounded-bl-sm bg-destructive/10 text-destructive"
                      : "rounded-bl-sm bg-secondary text-secondary-foreground"
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="rounded-2xl rounded-bl-sm bg-secondary px-4 py-2 text-sm text-muted-foreground">
                กำลังพิมพ์...
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>
        <form onSubmit={submit} className="flex gap-2 border-t p-3">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="พิมพ์ข้อความ..."
            aria-label="ข้อความ"
            className="min-w-0 flex-1 rounded-full border bg-background px-4 py-2 text-sm outline-hidden focus:ring-2 focus:ring-ring"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="shrink-0 rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            ส่ง
          </button>
        </form>
      </div>
    </div>
  );
}
