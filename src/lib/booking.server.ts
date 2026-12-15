// Server-only booking logic shared by the web UI's server functions and the external HTTP API.
import { z } from "zod";
import { getSupabase } from "./supabase.server";
import {
  bangkokNow,
  isActiveBooking,
  isOccupiedAt,
  normTime,
  timesOverlap,
  type Booking,
  type Room,
} from "./rooms";

export type FailCode = "not_configured" | "db_error" | "not_found" | "invalid" | "conflict";
export type Fail = { error: FailCode; message?: string | undefined };

export const HTTP_STATUS: Record<FailCode, number> = {
  invalid: 400,
  not_found: 404,
  conflict: 409,
  db_error: 500,
  not_configured: 503,
};

const BOOKING_COLUMNS =
  "id, room_id, full_name, date, start_time, end_time, people_count, purpose, status";
export const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "รูปแบบวันที่ต้องเป็น YYYY-MM-DD");
const timeSchema = z.string().regex(/^\d{1,2}:\d{2}(:\d{2})?$/, "รูปแบบเวลาต้องเป็น HH:MM");
const roomIdSchema = z.coerce.number().int().positive();

export const createBookingInput = z.object({
  roomId: roomIdSchema,
  fullName: z.string().trim().min(1).max(200),
  studentId: z.string().trim().min(1).max(50),
  date: dateSchema,
  startTime: timeSchema,
  endTime: timeSchema,
  peopleCount: z.coerce.number().int().min(1).max(1000),
  purpose: z.string().trim().max(500).optional(),
});

export const checkoutInput = z
  .object({
    bookingId: z.coerce.number().int().positive().optional(),
    roomId: roomIdSchema.optional(),
    studentId: z.string().trim().min(1).max(50).optional(),
  })
  .refine((d) => d.bookingId !== undefined || d.roomId !== undefined, {
    message: "ต้องระบุ bookingId หรือ roomId",
  });

function dbFail(where: string, error: { message: string }): Fail {
  console.error(`${where} failed`, error);
  return { error: "db_error", message: error.message };
}

/** Rooms with their status right now, plus each room's active bookings on `date` (default: today). */
export async function getRoomsWithBookings(
  date?: string,
): Promise<{ date: string; now: string; rooms: (Room & { bookings: Booking[] })[] } | Fail> {
  const db = getSupabase();
  if (!db) return { error: "not_configured" };
  const now = bangkokNow();
  const day = date ?? now.date;
  const dates = day === now.date ? [day] : [day, now.date];
  const [rooms, bookings] = await Promise.all([
    db.from("rooms").select("id, name, capacity, equipment").order("id"),
    db.from("bookings").select(BOOKING_COLUMNS).in("date", dates).order("start_time"),
  ]);
  if (rooms.error) return dbFail("rooms", rooms.error);
  if (bookings.error) return dbFail("bookings", bookings.error);
  const all = bookings.data as Booking[];
  return {
    date: day,
    now: `${now.date} ${now.time}`,
    rooms: rooms.data.map((r) => ({
      id: String(r.id),
      name: r.name,
      capacity: r.capacity,
      equipment: r.equipment,
      status: isOccupiedAt(all, r.id, now.date, now.time) ? "occupied" : "available",
      bookings: all.filter((b) => b.room_id === r.id && b.date === day && isActiveBooking(b)),
    })),
  };
}

export async function getRoomBookings(
  roomId: number,
  date?: string,
): Promise<{ bookings: Booking[] } | Fail> {
  const db = getSupabase();
  if (!db) return { error: "not_configured" };
  const { data, error } = await db
    .from("bookings")
    .select(BOOKING_COLUMNS)
    .eq("room_id", roomId)
    .eq("date", date ?? bangkokNow().date)
    .order("start_time");
  if (error) return dbFail("listBookings", error);
  return { bookings: (data as Booking[]).filter(isActiveBooking) };
}

export async function bookRoom(
  input: z.infer<typeof createBookingInput>,
): Promise<{ booking: Booking } | Fail> {
  const db = getSupabase();
  if (!db) return { error: "not_configured" };
  const start = normTime(input.startTime);
  const end = normTime(input.endTime);
  const now = bangkokNow();
  if (end <= start) return { error: "invalid", message: "เวลาสิ้นสุดต้องหลังเวลาเริ่ม" };
  if (input.date < now.date || (input.date === now.date && end <= now.time))
    return { error: "invalid", message: "ไม่สามารถจองเวลาที่ผ่านมาแล้ว" };

  const room = await db.from("rooms").select("id, capacity").eq("id", input.roomId).maybeSingle();
  if (room.error) return dbFail("bookRoom/room", room.error);
  if (!room.data) return { error: "not_found", message: "ไม่พบห้องนี้" };
  if (input.peopleCount > room.data.capacity)
    return { error: "invalid", message: `ห้องนี้รับได้สูงสุด ${room.data.capacity} คน` };

  const existing = await db
    .from("bookings")
    .select(BOOKING_COLUMNS)
    .eq("room_id", input.roomId)
    .eq("date", input.date);
  if (existing.error) return dbFail("bookRoom/existing", existing.error);
  const clash = (existing.data as Booking[]).find(
    (b) => isActiveBooking(b) && timesOverlap(start, end, b.start_time, b.end_time),
  );
  if (clash)
    return {
      error: "conflict",
      message: `ช่วงเวลานี้ถูกจองแล้ว (${clash.start_time.slice(0, 5)}–${clash.end_time.slice(0, 5)})`,
    };

  const { data, error } = await db
    .from("bookings")
    .insert({
      room_id: input.roomId,
      full_name: input.fullName,
      student_id: input.studentId,
      date: input.date,
      start_time: start,
      end_time: end,
      people_count: input.peopleCount,
      purpose: input.purpose || null,
    })
    .select(BOOKING_COLUMNS)
    .single();
  if (error) return dbFail("bookRoom/insert", error);
  return { booking: data as Booking };
}

/**
 * Check out of a booking that is in progress: its end time becomes now, so the room frees up
 * immediately. Find it by bookingId, or by roomId (the booking in progress in that room now).
 * If studentId is given it must match the booking.
 */
export async function checkoutRoom(
  input: z.infer<typeof checkoutInput>,
): Promise<{ booking: Booking } | Fail> {
  const db = getSupabase();
  if (!db) return { error: "not_configured" };
  const now = bangkokNow();

  let query = db
    .from("bookings")
    .select(BOOKING_COLUMNS + ", student_id")
    .eq("date", now.date);
  if (input.bookingId !== undefined) query = query.eq("id", input.bookingId);
  if (input.roomId !== undefined) query = query.eq("room_id", input.roomId);
  const { data, error } = await query;
  if (error) return dbFail("checkout/find", error);

  const rows = data as unknown as (Booking & { student_id: string })[];
  const current = rows.find(
    (b) =>
      isActiveBooking(b) &&
      b.status?.toLowerCase() !== "checked_out" &&
      normTime(b.start_time) <= now.time &&
      now.time < normTime(b.end_time),
  );
  if (!current)
    return {
      error: "not_found",
      message: "ไม่พบการจองที่กำลังใช้งานอยู่ตอนนี้ (ออกห้องได้เฉพาะช่วงเวลาที่จองไว้)",
    };
  if (input.studentId && input.studentId !== current.student_id)
    return { error: "invalid", message: "รหัสนักศึกษาไม่ตรงกับผู้จอง" };

  const update = (fields: Record<string, string>) =>
    db.from("bookings").update(fields).eq("id", current.id).select(BOOKING_COLUMNS).single();
  let res = await update({ end_time: now.time, status: "checked_out" });
  // 23514 = check_violation: the status column may not allow "checked_out"; shortening end_time is enough.
  if (res.error?.code === "23514") res = await update({ end_time: now.time });
  if (res.error) return dbFail("checkout/update", res.error);
  return { booking: res.data as Booking };
}
