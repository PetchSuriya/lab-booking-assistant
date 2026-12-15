import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { chat } from "../lib/chat.functions";
import { useHydrated } from "@tanstack/react-router";
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";
import { ArrowUpRight, DoorOpen, Users, MessageCircle, LayoutGrid, Plus, Minus, RotateCcw } from "lucide-react";
import { demoRooms, roomPresentation, type Booking, type Room } from "../lib/rooms";
import { createBooking, listBookings, listRooms } from "../lib/booking.functions";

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

const fieldClass = "w-full rounded-md border bg-background px-3 py-2 text-sm outline-hidden focus:ring-2 focus:ring-ring";

function todayInThailand() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date());
}

function RoomBookings({ room, onBooked }: { room: Room; onBooked: () => Promise<void> }) {
  const fetchBookings = useServerFn(listBookings);
  const book = useServerFn(createBooking);
  const [date, setDate] = useState(todayInThailand);
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  async function load(d = date) {
    setBookings(null);
    try {
      const r = await fetchBookings({ data: { roomId: Number(room.id), date: d } });
      setBookings("bookings" in r ? r.bookings : []);
    } catch {
      setBookings([]);
    }
  }

  useEffect(() => {
    void load(date);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setSaving(true);
    setNotice(null);
    try {
      const r = await book({
        data: {
          roomId: Number(room.id),
          fullName: String(f.get("fullName")),
          studentId: String(f.get("studentId")),
          date,
          startTime: String(f.get("startTime")),
          endTime: String(f.get("endTime")),
          peopleCount: Number(f.get("peopleCount")),
          purpose: String(f.get("purpose") ?? ""),
        },
      });
      if ("booking" in r) {
        setNotice({ ok: true, text: "จองสำเร็จแล้ว" });
        form.reset();
        await Promise.all([load(), onBooked()]);
      } else {
        setNotice({ ok: false, text: r.message && r.error !== "db_error" ? r.message : "จองไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" });
      }
    } catch {
      setNotice({ ok: false, text: "ข้อมูลไม่ครบหรือไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5 text-sm">
      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <strong className="text-sm font-semibold">รายการจอง</strong>
          <input type="date" aria-label="วันที่" value={date} min={todayInThailand()} onChange={(e) => e.target.value && setDate(e.target.value)} className="rounded-md border bg-background px-2 py-1 text-xs" />
        </div>
        {bookings === null ? (
          <p className="text-xs text-muted-foreground">กำลังโหลด...</p>
        ) : bookings.length === 0 ? (
          <p className="text-xs text-muted-foreground">ยังไม่มีการจองในวันนี้</p>
        ) : (
          <ul className="space-y-1.5">
            {bookings.map((b) => (
              <li key={b.id} className="flex justify-between gap-2 rounded-md bg-secondary px-3 py-2 text-xs">
                <span className="font-medium">{b.start_time.slice(0, 5)}–{b.end_time.slice(0, 5)}</span>
                <span className="truncate text-muted-foreground">{b.purpose || `${b.people_count} คน`}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <form onSubmit={submit} className="space-y-2.5 border-t pt-4">
        <strong className="block text-sm font-semibold">จองห้องนี้ ({date})</strong>
        <input name="fullName" required maxLength={200} placeholder="ชื่อ-นามสกุล" aria-label="ชื่อ-นามสกุล" className={fieldClass} />
        <input name="studentId" required maxLength={50} placeholder="รหัสนักศึกษา" aria-label="รหัสนักศึกษา" className={fieldClass} />
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs text-muted-foreground">เริ่ม<input name="startTime" type="time" required className={fieldClass} /></label>
          <label className="text-xs text-muted-foreground">สิ้นสุด<input name="endTime" type="time" required className={fieldClass} /></label>
        </div>
        <label className="block text-xs text-muted-foreground">จำนวนคน (สูงสุด {room.capacity})<input name="peopleCount" type="number" min={1} max={room.capacity} required className={fieldClass} /></label>
        <input name="purpose" maxLength={500} placeholder="วัตถุประสงค์ (ไม่บังคับ)" aria-label="วัตถุประสงค์" className={fieldClass} />
        {notice && <p role="status" className={`text-xs ${notice.ok ? "text-green-700" : "text-destructive"}`}>{notice.text}</p>}
        <button type="submit" disabled={saving} className="demo-toggle disabled:opacity-50">{saving ? "กำลังบันทึก..." : "ยืนยันการจอง"}<ArrowUpRight size={17} /></button>
      </form>
    </div>
  );
}

function Index() {
  const hydrated = useHydrated();
  const fetchRooms = useServerFn(listRooms);
  const [rooms, setRooms] = useState<Room[]>(demoRooms);
  const [live, setLive] = useState(false);
  const [loadState, setLoadState] = useState<"loading" | "ok" | "failed">("loading");
  const [selectedId, setSelectedId] = useState("101");

  async function refreshRooms() {
    try {
      const r = await fetchRooms();
      if ("rooms" in r && r.rooms.length > 0) {
        setRooms(r.rooms);
        setLive(true);
        setLoadState("ok");
        setSelectedId((id) => (r.rooms.some((room) => room.id === id) ? id : r.rooms[0]!.id));
        return;
      }
      if ("error" in r) console.error("listRooms", r);
    } catch (e) {
      console.error("listRooms", e);
    }
    setLoadState("failed");
  }

  useEffect(() => {
    void refreshRooms();
    const t = setInterval(() => void refreshRooms(), 60_000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selected = rooms.find((room) => room.id === selectedId) ?? rooms[0] ?? demoRooms[0]!;
  const available = rooms.filter((room) => room.status === "available").length;
  const presentation = roomPresentation(selected.status);

  return (
    <div className="room-app">
      <header className="app-header">
        <div className="header-inner">
          <div className="flex items-center gap-3"><span className="header-symbol"><DoorOpen size={22} /></span><div><h1>ผู้ช่วยจองห้องแล็บ</h1><p>ค้นหาห้องว่างได้ในมุมมองเดียว</p></div></div>
          <span className="demo-pill">{live ? "ข้อมูลจริง" : loadState === "loading" ? "กำลังโหลด..." : "โหมดตัวอย่าง"}</span>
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
            <div className="panel-title"><div><h3>ผังห้องแล็บ</h3><p>{live ? `สถานะ ณ ตอนนี้ · ${rooms.length} ห้อง` : `ผังสมมติ · ห้องตัวอย่าง ${rooms.length} ห้อง`}</p></div><div className="legend"><span><i className="available-dot" />ว่าง</span><span><i className="occupied-dot" />ไม่ว่าง</span></div></div>
            <div className="plan-surface">
              {hydrated ? <TransformWrapper initialScale={1} minScale={0.8} maxScale={2.5} wheel={{ step: 0.08 }} panning={{ excluded: ["button"] }} doubleClick={{ disabled: true }}>
                {({ zoomIn, zoomOut, resetTransform }) => <>
                  <div className="zoom-controls"><button aria-label="ขยายผัง" onClick={() => zoomIn()}><Plus size={17} /></button><button aria-label="ย่อผัง" onClick={() => zoomOut()}><Minus size={17} /></button><button aria-label="คืนขนาดผัง" onClick={() => resetTransform()}><RotateCcw size={15} /></button></div>
                  <TransformComponent wrapperStyle={{ width: "100%", height: "100%" }} contentStyle={{ width: "100%" }}>
                    <div className="floor-plan">
                      <div className="floor-label">{live ? "ผังห้อง" : "ผังห้องตัวอย่าง"}</div>
                      <div className="floor-rooms">{rooms.map((room, index) => {
                        const state = roomPresentation(room.status);
                        return <button key={room.id} aria-label={`${room.name} ${state.label}`} aria-pressed={selectedId === room.id} onClick={() => setSelectedId(room.id)} className={`floor-room ${state.className} ${selectedId === room.id ? "room-selected" : ""}`}>
                          <span className="room-number">{room.id}</span><span className="room-status"><i />{state.label}</span>
                          <span className="furniture" aria-hidden="true">{Array.from({ length: 6 }, (_, desk) => <span className="desk" key={desk}><span /></span>)}</span>
                          <span className="room-caption">{room.name}</span><span className={`room-door ${index < 3 ? "door-bottom" : "door-top"}`} aria-hidden="true" />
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
            <p className="detail-description">{live ? (selected.equipment || "ห้องปฏิบัติการ") : "ห้องปฏิบัติการคอมพิวเตอร์ (ตัวอย่าง)"}</p>
            <div className="capacity-row"><Users size={18} /><span>ความจุ</span><strong>{selected.capacity} คน</strong></div>
            {live ? <RoomBookings key={selected.id} room={selected} onBooked={refreshRooms} /> : <>
            <div className="detail-info">{selected.status === "available" ? "ห้องนี้แสดงเป็นสีเขียวเมื่อว่าง" : "ห้องนี้แสดงเป็นสีแดงเมื่อไม่ว่าง"}<br /><span>สถานะนี้เป็นข้อมูลตัวอย่าง ไม่ใช่การจองจริง</span></div>
            <button className="demo-toggle" onClick={() => setRooms((current) => current.map((room) => room.id === selected.id ? { ...room, status: room.status === "available" ? "occupied" : "available" } : room))}>ทดลองเปลี่ยนเป็น{selected.status === "available" ? "ไม่ว่าง" : "ว่าง"}<ArrowUpRight size={17} /></button>
            <p className="demo-toggle-note">สำหรับดูการเปลี่ยนสีเท่านั้น ไม่บันทึกการจอง</p>
          </>}
          </aside>
        </div>
        {!live && loadState === "failed" && <div className="sample-notice"><span className="notice-dot" /><p><strong>กำลังแสดงข้อมูลตัวอย่าง</strong> เชื่อมต่อฐานข้อมูลการจองไม่สำเร็จ ชื่อห้อง ผัง และสถานะจึงยังไม่ใช่ข้อมูลจริง</p></div>}
        <details className="chat-disclosure"><summary><MessageCircle size={19} /><span>พูดคุยกับผู้ช่วยจองห้องแล็บ</span><span className="chat-summary-note">เปิดแชท</span></summary><div className="p-4"><ChatPanel /></div></details>
      </main>
      <footer className="app-footer">ผู้ช่วยจองห้องแล็บ · ดูสถานะห้องได้อย่างชัดเจน</footer>
    </div>
  );
}
