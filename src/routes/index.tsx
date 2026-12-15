import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { useHydrated } from "@tanstack/react-router";
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";
import { ArrowUpRight, DoorOpen, Users, LayoutGrid, Plus, Minus, RotateCcw } from "lucide-react";
import { demoRooms, roomPresentation, type Booking, type Room } from "../lib/rooms";
import { checkout, createBooking, currentBooking, listRooms } from "../lib/booking.functions";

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

const BOTNOI_BOT_ID = "6b1fa18dbbd1a61128076d84";

declare global {
  interface Window { BN?: { init: (opts: { version: string }) => void } }
}

// Botnoi customer chat widget (floating bubble). Mounted client-side only, once per page.
function BotnoiChat() {
  useEffect(() => {
    if (document.getElementById("bn-jssdk")) return;
    if (!document.getElementById("bn-root")) {
      const root = document.createElement("div");
      root.id = "bn-root";
      document.body.appendChild(root);
    }
    const box = document.createElement("div");
    box.className = "bn-customerchat";
    box.setAttribute("bot_id", BOTNOI_BOT_ID);
    box.setAttribute("theme_color", "#ffd5b3");
    document.body.appendChild(box);
    const js = document.createElement("script");
    js.id = "bn-jssdk";
    js.src = "https://console.botnoi.ai/customerchat/index.js";
    js.async = true;
    js.onload = () => window.BN?.init({ version: "1.0" });
    document.body.appendChild(js);
  }, []);
  return null;
}

const fieldClass = "w-full rounded-md border bg-background px-3 py-2 text-sm outline-hidden focus:ring-2 focus:ring-ring";

function RoomBookings({ room, onChanged }: { room: Room; onChanged: () => Promise<void> }) {
  const fetchBooking = useServerFn(currentBooking);
  const book = useServerFn(createBooking);
  const leave = useServerFn(checkout);
  const [booking, setBooking] = useState<Booking | null | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  async function load() {
    try {
      const r = await fetchBooking({ data: { roomId: Number(room.id) } });
      setBooking("booking" in r ? r.booking : null);
    } catch {
      setBooking(null);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room.status]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fullName = String(new FormData(form).get("fullName"));
    const occupied = booking != null;
    setSaving(true);
    setNotice(null);
    try {
      const r = occupied
        ? await leave({ data: { roomId: Number(room.id), fullName } })
        : await book({ data: { roomId: Number(room.id), fullName } });
      if ("booking" in r) {
        setNotice({ ok: true, text: occupied ? "ออกจากห้องแล้ว ห้องว่างแล้ว" : "จองสำเร็จแล้ว" });
        form.reset();
        await Promise.all([load(), onChanged()]);
      } else {
        setNotice({ ok: false, text: r.message && r.error !== "db_error" ? r.message : "ทำรายการไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" });
      }
    } catch {
      setNotice({ ok: false, text: "ข้อมูลไม่ครบหรือไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง" });
    } finally {
      setSaving(false);
    }
  }

  if (booking === undefined) return <p className="text-xs text-muted-foreground">กำลังโหลด...</p>;
  return (
    <form onSubmit={submit} className="space-y-2.5 border-t pt-4 text-sm">
      {booking ? <>
        <p className="rounded-md bg-secondary px-3 py-2 text-xs">จองโดย <span className="font-medium">{booking.full_name}</span></p>
        <strong className="block text-sm font-semibold">ออกจากห้อง</strong>
        <input name="fullName" required maxLength={200} placeholder="ชื่อผู้จอง (เพื่อยืนยัน)" aria-label="ชื่อผู้จอง" className={fieldClass} />
      </> : <>
        <strong className="block text-sm font-semibold">จองห้องนี้</strong>
        <input name="fullName" required maxLength={200} placeholder="ชื่อผู้จอง" aria-label="ชื่อผู้จอง" className={fieldClass} />
      </>}
      {notice && <p role="status" className={`text-xs ${notice.ok ? "text-green-700" : "text-destructive"}`}>{notice.text}</p>}
      <button type="submit" disabled={saving} className="demo-toggle disabled:opacity-50">{saving ? "กำลังบันทึก..." : booking ? "ยืนยันออกจากห้อง" : "ยืนยันการจอง"}<ArrowUpRight size={17} /></button>
      <p className="text-xs text-muted-foreground">ห้องที่จองจะไม่ว่างจนกว่าจะออกจากห้อง (หรือสิ้นวัน)</p>
    </form>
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
            {live ? <RoomBookings key={selected.id} room={selected} onChanged={refreshRooms} /> : <>
            <div className="detail-info">{selected.status === "available" ? "ห้องนี้แสดงเป็นสีเขียวเมื่อว่าง" : "ห้องนี้แสดงเป็นสีแดงเมื่อไม่ว่าง"}<br /><span>สถานะนี้เป็นข้อมูลตัวอย่าง ไม่ใช่การจองจริง</span></div>
            <button className="demo-toggle" onClick={() => setRooms((current) => current.map((room) => room.id === selected.id ? { ...room, status: room.status === "available" ? "occupied" : "available" } : room))}>ทดลองเปลี่ยนเป็น{selected.status === "available" ? "ไม่ว่าง" : "ว่าง"}<ArrowUpRight size={17} /></button>
            <p className="demo-toggle-note">สำหรับดูการเปลี่ยนสีเท่านั้น ไม่บันทึกการจอง</p>
          </>}
          </aside>
        </div>
        {!live && loadState === "failed" && <div className="sample-notice"><span className="notice-dot" /><p><strong>กำลังแสดงข้อมูลตัวอย่าง</strong> เชื่อมต่อฐานข้อมูลการจองไม่สำเร็จ ชื่อห้อง ผัง และสถานะจึงยังไม่ใช่ข้อมูลจริง</p></div>}
      </main>
      <BotnoiChat />
      <footer className="app-footer">ผู้ช่วยจองห้องแล็บ · ดูสถานะห้องได้อย่างชัดเจน</footer>
    </div>
  );
}
