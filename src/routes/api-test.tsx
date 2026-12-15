import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, KeyRound, Send } from "lucide-react";

export const Route = createFileRoute("/api-test")({
  head: () => ({
    meta: [{ title: "ทดสอบ API · ผู้ช่วยจองห้องแล็บ" }, { name: "robots", content: "noindex" }],
  }),
  component: ApiTestPage,
});

type Method = "GET" | "POST";
type Result =
  { status: number; ms: number; body: string } | { status: 0; ms: number; body: string };

function todayInThailand() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date());
}

const field =
  "w-full rounded-md border bg-background px-3 py-2 text-sm outline-hidden focus:ring-2 focus:ring-ring";
const label = "block space-y-1 text-xs text-muted-foreground";

function pretty(text: string) {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
}

function EndpointCard({
  title,
  description,
  method,
  path,
  apiKey,
  body,
  children,
}: {
  title: string;
  description: string;
  method: Method;
  path: string;
  apiKey: string;
  body?: Record<string, unknown>;
  children: React.ReactNode;
}) {
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);
  const bodyText = body ? JSON.stringify(body, null, 2) : null;
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const curl =
    `curl -X ${method} "${origin}${path}" \\\n  -H "Authorization: Bearer <API_KEY>"` +
    (bodyText
      ? ` \\\n  -H "Content-Type: application/json" \\\n  -d '${JSON.stringify(body)}'`
      : "");

  async function run() {
    setLoading(true);
    const started = performance.now();
    try {
      const res = await fetch(path, {
        method,
        headers: {
          Authorization: `Bearer ${apiKey}`,
          ...(bodyText ? { "Content-Type": "application/json" } : {}),
        },
        ...(bodyText ? { body: bodyText } : {}),
      });
      setResult({
        status: res.status,
        ms: Math.round(performance.now() - started),
        body: pretty(await res.text()),
      });
    } catch (e) {
      setResult({ status: 0, ms: Math.round(performance.now() - started), body: String(e) });
    } finally {
      setLoading(false);
    }
  }

  const ok = result && result.status >= 200 && result.status < 300;
  return (
    <section className="rounded-xl border bg-background">
      <header className="border-b px-5 py-4">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded px-2 py-0.5 font-mono text-[11px] font-semibold ${method === "GET" ? "bg-blue-100 text-blue-800" : "bg-amber-100 text-amber-900"}`}
          >
            {method}
          </span>
          <code className="font-mono text-sm">{path.split("?")[0]}</code>
        </div>
        <h2 className="mt-2 text-base font-semibold">{title}</h2>
        <p className="mt-1 text-xs text-muted-foreground">{description}</p>
      </header>
      <div className="grid gap-5 p-5 lg:grid-cols-2">
        <div className="space-y-3">
          {children}
          <button
            onClick={run}
            disabled={loading || !apiKey}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            <Send size={15} />
            {loading ? "กำลังส่ง..." : !apiKey ? "ใส่ API key ก่อน" : "ส่งคำขอ"}
          </button>
          <details className="text-xs">
            <summary className="cursor-pointer text-muted-foreground">ดูคำสั่ง curl</summary>
            <pre className="mt-2 overflow-x-auto rounded-md bg-muted p-3 font-mono text-[11px] leading-relaxed">
              {curl}
            </pre>
          </details>
        </div>
        <div className="min-w-0 space-y-2">
          {bodyText && (
            <>
              <p className="text-xs font-medium">Request body</p>
              <pre className="max-h-48 overflow-auto rounded-md bg-muted p-3 font-mono text-[11px] leading-relaxed">
                {bodyText}
              </pre>
            </>
          )}
          <div className="flex items-center justify-between text-xs font-medium">
            <span>Response</span>
            {result && (
              <span className={ok ? "text-green-700" : "text-destructive"}>
                {result.status === 0 ? "เชื่อมต่อไม่ได้" : `HTTP ${result.status}`} · {result.ms} ms
              </span>
            )}
          </div>
          <pre
            aria-live="polite"
            className="max-h-80 min-h-24 overflow-auto rounded-md border bg-muted/40 p-3 font-mono text-[11px] leading-relaxed"
          >
            {result ? result.body : "ยังไม่ได้ส่งคำขอ"}
          </pre>
        </div>
      </div>
    </section>
  );
}

function ApiTestPage() {
  const [apiKey, setApiKey] = useState("");
  useEffect(() => {
    try {
      setApiKey(sessionStorage.getItem("booking_api_key") ?? "");
    } catch {
      /* storage unavailable */
    }
  }, []);
  function saveKey(v: string) {
    setApiKey(v);
    try {
      sessionStorage.setItem("booking_api_key", v);
    } catch {
      /* storage unavailable */
    }
  }

  const [roomsDate, setRoomsDate] = useState(todayInThailand);
  const [booking, setBooking] = useState({
    roomId: "1",
    fullName: "ทดสอบ ระบบ",
    studentId: "6500000000",
    date: todayInThailand(),
    startTime: "13:00",
    endTime: "15:00",
    peopleCount: "5",
    purpose: "ทดสอบ API",
  });
  const [checkout, setCheckout] = useState({
    by: "roomId" as "roomId" | "bookingId",
    id: "1",
    studentId: "",
  });
  const setB = (k: keyof typeof booking) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setBooking((b) => ({ ...b, [k]: e.target.value }));

  const bookingBody = {
    roomId: Number(booking.roomId),
    fullName: booking.fullName,
    studentId: booking.studentId,
    date: booking.date,
    startTime: booking.startTime,
    endTime: booking.endTime,
    peopleCount: Number(booking.peopleCount),
    ...(booking.purpose ? { purpose: booking.purpose } : {}),
  };
  const checkoutBody = {
    [checkout.by]: Number(checkout.id),
    ...(checkout.studentId ? { studentId: checkout.studentId } : {}),
  };

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4">
          <div>
            <h1 className="text-lg font-semibold">ทดสอบ API</h1>
            <p className="text-xs text-muted-foreground">
              สำหรับระบบอื่นที่เชื่อมต่อกับระบบจองห้องแล็บ
            </p>
          </div>
          <Link
            to="/"
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft size={16} /> กลับหน้าหลัก
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-5xl space-y-5 px-4 py-6">
        <section className="rounded-xl border bg-background p-5">
          <label className="block space-y-2">
            <span className="flex items-center gap-2 text-sm font-semibold">
              <KeyRound size={16} /> API key
            </span>
            <input
              type="password"
              autoComplete="off"
              value={apiKey}
              onChange={(e) => saveKey(e.target.value)}
              placeholder="ค่า BOOKING_API_KEY"
              className={`${field} font-mono`}
            />
          </label>
          <p className="mt-2 text-xs text-muted-foreground">
            ส่งเป็น <code>Authorization: Bearer &lt;key&gt;</code> หรือ <code>x-api-key</code> ·
            เก็บไว้ในแท็บนี้เท่านั้น ปิดแท็บแล้วหายไป
          </p>
          <p className="mt-1 text-xs text-destructive">
            หมายเหตุ: การจองและออกห้องในหน้านี้บันทึกลงฐานข้อมูลจริง
          </p>
        </section>

        <EndpointCard
          title="1. ดูห้อง"
          description="รายการห้องทั้งหมด พร้อมสถานะตอนนี้ (available / occupied) และรายการจองของวันที่เลือก"
          method="GET"
          path={`/api/rooms?date=${roomsDate}`}
          apiKey={apiKey}
        >
          <label className={label}>
            วันที่ (date)
            <input
              type="date"
              value={roomsDate}
              onChange={(e) => setRoomsDate(e.target.value)}
              className={field}
            />
          </label>
        </EndpointCard>

        <EndpointCard
          title="2. จองห้อง"
          description="สร้างการจองใหม่ ระบบตรวจความจุห้อง เวลาที่ผ่านมาแล้ว และเวลาที่ชนกับการจองอื่น"
          method="POST"
          path="/api/bookings"
          apiKey={apiKey}
          body={bookingBody}
        >
          <div className="grid grid-cols-2 gap-3">
            <label className={label}>
              roomId
              <input
                type="number"
                min={1}
                value={booking.roomId}
                onChange={setB("roomId")}
                className={field}
              />
            </label>
            <label className={label}>
              peopleCount
              <input
                type="number"
                min={1}
                value={booking.peopleCount}
                onChange={setB("peopleCount")}
                className={field}
              />
            </label>
          </div>
          <label className={label}>
            fullName
            <input value={booking.fullName} onChange={setB("fullName")} className={field} />
          </label>
          <label className={label}>
            studentId
            <input value={booking.studentId} onChange={setB("studentId")} className={field} />
          </label>
          <label className={label}>
            date
            <input type="date" value={booking.date} onChange={setB("date")} className={field} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className={label}>
              startTime
              <input
                type="time"
                value={booking.startTime}
                onChange={setB("startTime")}
                className={field}
              />
            </label>
            <label className={label}>
              endTime
              <input
                type="time"
                value={booking.endTime}
                onChange={setB("endTime")}
                className={field}
              />
            </label>
          </div>
          <label className={label}>
            purpose (ไม่บังคับ)
            <input value={booking.purpose} onChange={setB("purpose")} className={field} />
          </label>
        </EndpointCard>

        <EndpointCard
          title="3. ออกห้อง"
          description="จบการใช้ห้องก่อนเวลา การจองที่กำลังใช้อยู่จะสิ้นสุด ณ ตอนนี้ ห้องจึงว่างทันที ใช้ได้เฉพาะช่วงเวลาที่จองไว้"
          method="POST"
          path="/api/checkout"
          apiKey={apiKey}
          body={checkoutBody}
        >
          <div className="grid grid-cols-2 gap-3">
            <label className={label}>
              ค้นหาด้วย
              <select
                value={checkout.by}
                onChange={(e) =>
                  setCheckout((c) => ({ ...c, by: e.target.value as "roomId" | "bookingId" }))
                }
                className={field}
              >
                <option value="roomId">roomId (ห้องที่ใช้อยู่)</option>
                <option value="bookingId">bookingId</option>
              </select>
            </label>
            <label className={label}>
              {checkout.by}
              <input
                type="number"
                min={1}
                value={checkout.id}
                onChange={(e) => setCheckout((c) => ({ ...c, id: e.target.value }))}
                className={field}
              />
            </label>
          </div>
          <label className={label}>
            studentId (ไม่บังคับ ถ้าใส่ต้องตรงกับผู้จอง)
            <input
              value={checkout.studentId}
              onChange={(e) => setCheckout((c) => ({ ...c, studentId: e.target.value }))}
              className={field}
            />
          </label>
        </EndpointCard>
      </main>
    </div>
  );
}
