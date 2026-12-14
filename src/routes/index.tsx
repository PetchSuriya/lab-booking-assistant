import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { chat } from "../lib/chat.functions";
import { useHydrated } from "@tanstack/react-router";
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";
import { ArrowUpRight, DoorOpen, Users, MessageCircle, LayoutGrid, Plus, Minus, RotateCcw } from "lucide-react";
import { demoRooms, roomPresentation, type Room } from "../lib/rooms";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ผู้ช่วยจองห้องแล็บ" },
      { name: "description", content: "ดูผังห้องแล็บและสถานะห้องว่าง พร้อมผู้ช่วยการจอง" },
      { property: "og:title", content: "ผู้ช่วยจองห้องแล็บ" },
      { property: "og:description", content: "ดูผังห้องแล็บและสถานะห้องว่าง พร้อมผู้ช่วยการจอง" },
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

function ChatPanel() {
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
    <div className="flex min-h-0 flex-1">
      <div className="flex h-[400px] w-full flex-col overflow-hidden rounded-xl border bg-background">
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

function Index() {
  const hydrated = useHydrated();
  const [rooms, setRooms] = useState<Room[]>(demoRooms);
  const [selectedId, setSelectedId] = useState("101");
  const selected = rooms.find((room) => room.id === selectedId) ?? demoRooms[0]!;
  const available = rooms.filter((room) => room.status === "available").length;
  const presentation = roomPresentation(selected.status);

  return (
    <div className="room-app">
      <header className="app-header">
        <div className="header-inner">
          <div className="flex items-center gap-3"><span className="header-symbol"><DoorOpen size={22} /></span><div><h1>ผู้ช่วยจองห้องแล็บ</h1><p>ค้นหาห้องว่างได้ในมุมมองเดียว</p></div></div>
          <span className="demo-pill">โหมดตัวอย่าง</span>
        </div>
      </header>
      <main className="room-main">
        <div className="page-intro"><div><p className="eyebrow">พื้นที่สำหรับการเรียนรู้</p><h2>ห้องไหนว่าง ดูได้ที่นี่</h2><p>เลือกห้องบนผังเพื่อดูรายละเอียดและสถานะการใช้งาน</p></div><span className="intro-note"><LayoutGrid size={16} /> มุมมองผังห้อง</span></div>
        <div className="summary-grid">
          <div className="summary-card"><span className="summary-icon"><DoorOpen size={22} /></span><div><p>ห้องทั้งหมด</p><strong>{rooms.length} <small>ห้อง</small></strong></div></div>
          <div className="summary-card available-summary"><span className="status-dot" /><div><p>พร้อมใช้งาน</p><strong>{available} <small>ห้อง</small></strong></div></div>
          <div className="summary-card occupied-summary"><span className="status-dot" /><div><p>ไม่ว่าง</p><strong>{rooms.length - available} <small>ห้อง</small></strong></div></div>
        </div>
        <div className="workspace-grid">
          <section className="plan-panel" aria-label="ผังห้องแล็บ">
            <div className="panel-title"><div><h3>ผังห้องแล็บ</h3><p>ผังสมมติ · ห้องตัวอย่าง 6 ห้อง</p></div><div className="legend"><span><i className="available-dot" />ว่าง</span><span><i className="occupied-dot" />ไม่ว่าง</span></div></div>
            <div className="plan-surface">
              {hydrated ? <TransformWrapper initialScale={1} minScale={0.8} maxScale={2.5} wheel={{ step: 0.08 }} panning={{ excluded: ["button"] }} doubleClick={{ disabled: true }}>
                {({ zoomIn, zoomOut, resetTransform }) => <>
                  <div className="zoom-controls"><button aria-label="ขยายผัง" onClick={() => zoomIn()}><Plus size={17} /></button><button aria-label="ย่อผัง" onClick={() => zoomOut()}><Minus size={17} /></button><button aria-label="คืนขนาดผัง" onClick={() => resetTransform()}><RotateCcw size={15} /></button></div>
                  <TransformComponent wrapperStyle={{ width: "100%", height: "100%" }} contentStyle={{ width: "100%" }}>
                    <div className="floor-plan">
                      <div className="floor-label">ผังห้องตัวอย่าง</div>
                      <div className="floor-rooms">{rooms.map((room, index) => {
                        const state = roomPresentation(room.status);
                        return <button key={room.id} aria-label={`${room.name} ${state.label}`} aria-pressed={selectedId === room.id} onClick={() => setSelectedId(room.id)} className={`floor-room ${state.className} ${selectedId === room.id ? "room-selected" : ""}`}>
                          <span className="room-number">{room.id}</span><span className="room-status"><i />{state.label}</span>
                          <span className="furniture" aria-hidden="true">{Array.from({ length: 6 }, (_, desk) => <span className="desk" key={desk}><span /></span>)}</span>
                          <span className="room-caption">ห้องแล็บ {room.id}</span><span className={`room-door ${index < 3 ? "door-bottom" : "door-top"}`} aria-hidden="true" />
                        </button>;
                      })}</div>
                      <div className="corridor"><span>ทางเดิน</span><span>ทางเข้า ↑</span></div>
                    </div>
                  </TransformComponent>
                </>}
              </TransformWrapper> : <div className="plan-loading">กำลังแสดงผังห้อง...</div>}
            </div>
            <div className="plan-footer"><span>เลือกห้องเพื่อดูรายละเอียด</span><span>เลื่อนเพื่อขยาย · ลากเพื่อเลื่อนผัง</span></div>
          </section>
          <aside className="detail-panel">
            <p className="eyebrow">รายละเอียดห้อง</p>
            <div className={`detail-illustration ${presentation.className}`}><DoorOpen size={60} strokeWidth={1.2} /><span>{selected.id}</span></div>
            <div className="detail-heading"><h3>{selected.name}</h3><span className={`detail-status ${presentation.className}`}>{presentation.label}</span></div>
            <p className="detail-description">ห้องปฏิบัติการคอมพิวเตอร์ (ตัวอย่าง)</p>
            <div className="capacity-row"><Users size={18} /><span>ความจุ</span><strong>{selected.capacity} คน</strong></div>
            <div className="detail-info">{selected.status === "available" ? "ห้องนี้แสดงเป็นสีเขียวเมื่อว่าง" : "ห้องนี้แสดงเป็นสีแดงเมื่อไม่ว่าง"}<br /><span>สถานะนี้เป็นข้อมูลตัวอย่าง ไม่ใช่การจองจริง</span></div>
            <button className="demo-toggle" onClick={() => setRooms((current) => current.map((room) => room.id === selected.id ? { ...room, status: room.status === "available" ? "occupied" : "available" } : room))}>ทดลองเปลี่ยนเป็น{selected.status === "available" ? "ไม่ว่าง" : "ว่าง"}<ArrowUpRight size={17} /></button>
            <p className="demo-toggle-note">สำหรับดูการเปลี่ยนสีเท่านั้น ไม่บันทึกการจอง</p>
          </aside>
        </div>
        <div className="sample-notice"><span className="notice-dot" /><p><strong>กำลังแสดงข้อมูลตัวอย่าง</strong> ชื่อห้อง ผัง และสถานะยังไม่เชื่อมกับระบบจองจริง</p></div>
        <details className="chat-disclosure"><summary><MessageCircle size={19} /><span>พูดคุยกับผู้ช่วยจองห้องแล็บ</span><span className="chat-summary-note">เปิดแชท</span></summary><div className="p-4"><ChatPanel /></div></details>
      </main>
      <footer className="app-footer">ผู้ช่วยจองห้องแล็บ · ดูสถานะห้องได้อย่างชัดเจน</footer>
    </div>
  );
}
