// Server-only booking logic shared by the web UI's server functions and the external HTTP API.
// A booking is just who booked (fullName) and which room (roomId): the room is occupied from the
// moment it is booked until checkout, or until the end of the day at the latest.
import { z } from "zod";
import { getSupabase } from "./supabase.server";
import {
  END_OF_DAY,
  bangkokNow,
  isCurrentBooking,
  toBooking,
  type Booking,
  type BookingRow,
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

const ROW_COLUMNS = "id, room_id, full_name, date, start_time, end_time, status";
const roomIdSchema = z.coerce.number().int().positive();
const fullNameSchema = z.string().trim().min(1).max(200);

export const createBookingInput = z.object({
  roomId: roomIdSchema,
  fullName: fullNameSchema,
});

export const checkoutInput = z
  .object({
    bookingId: z.coerce.number().int().positive().optional(),
    roomId: roomIdSchema.optional(),
    fullName: fullNameSchema.optional(),
  })
  .refine((d) => d.bookingId !== undefined || d.roomId !== undefined, {
    message: "ต้องระบุ bookingId หรือ roomId",
  });

function dbFail(where: string, error: { message: string }): Fail {
  console.error(`${where} failed`, error);
  return { error: "db_error", message: error.message };
}

/** Today's bookings that still hold their room right now. */
async function currentBookings(roomId?: number): Promise<BookingRow[] | Fail> {
  const db = getSupabase();
  if (!db) return { error: "not_configured" };
  const now = bangkokNow();
  let query = db.from("bookings").select(ROW_COLUMNS).eq("date", now.date);
  if (roomId !== undefined) query = query.eq("room_id", roomId);
  const { data, error } = await query.order("id");
  if (error) return dbFail("currentBookings", error);
  return (data as BookingRow[]).filter((b) => isCurrentBooking(b, now.date, now.time));
}

/** Rooms with their status right now; an occupied room carries its booking (who booked it). */
export async function getRoomsWithBookings(): Promise<
  { now: string; rooms: (Room & { booking: Booking | null })[] } | Fail
> {
  const db = getSupabase();
  if (!db) return { error: "not_configured" };
  const now = bangkokNow();
  const [rooms, bookings] = await Promise.all([
    db.from("rooms").select("id, name, capacity, equipment").order("id"),
    currentBookings(),
  ]);
  if (rooms.error) return dbFail("rooms", rooms.error);
  if ("error" in bookings) return bookings;
  return {
    now: `${now.date} ${now.time}`,
    rooms: rooms.data.map((r) => {
      const b = bookings.find((x) => x.room_id === r.id);
      return {
        id: String(r.id),
        name: r.name,
        capacity: r.capacity,
        equipment: r.equipment,
        status: b ? "occupied" : "available",
        booking: b ? toBooking(b) : null,
      };
    }),
  };
}

/** The booking holding a room right now, or null when the room is free. */
export async function getRoomBooking(roomId: number): Promise<{ booking: Booking | null } | Fail> {
  const r = await currentBookings(roomId);
  if ("error" in r) return r;
  return { booking: r[0] ? toBooking(r[0]) : null };
}

export async function bookRoom(
  input: z.infer<typeof createBookingInput>,
): Promise<{ booking: Booking } | Fail> {
  const db = getSupabase();
  if (!db) return { error: "not_configured" };

  const room = await db.from("rooms").select("id").eq("id", input.roomId).maybeSingle();
  if (room.error) return dbFail("bookRoom/room", room.error);
  if (!room.data) return { error: "not_found", message: "ไม่พบห้องนี้" };

  const taken = await currentBookings(input.roomId);
  if ("error" in taken) return taken;
  if (taken[0]) return { error: "conflict", message: `ห้องนี้ถูกจองแล้วโดย ${taken[0].full_name}` };

  const now = bangkokNow();
  const { data, error } = await db
    .from("bookings")
    .insert({
      room_id: input.roomId,
      full_name: input.fullName,
      // Required by the table but no longer collected: fixed values.
      student_id: "",
      people_count: 1,
      // Occupied from now until checkout (or end of day).
      date: now.date,
      start_time: now.time,
      end_time: END_OF_DAY,
    })
    .select(ROW_COLUMNS)
    .single();
  if (error) return dbFail("bookRoom/insert", error);
  return { booking: toBooking(data as BookingRow) };
}

/**
 * Check out: the booking holding the room ends now, so the room frees up immediately.
 * Find it by bookingId, or by roomId. If fullName is given it must match the booking.
 */
export async function checkoutRoom(
  input: z.infer<typeof checkoutInput>,
): Promise<{ booking: Booking } | Fail> {
  const db = getSupabase();
  if (!db) return { error: "not_configured" };
  const rows = await currentBookings(input.roomId);
  if ("error" in rows) return rows;
  const current = rows.find((b) => input.bookingId === undefined || b.id === input.bookingId);
  if (!current) return { error: "not_found", message: "ไม่พบการจองที่กำลังใช้ห้องอยู่ตอนนี้" };
  if (input.fullName && input.fullName !== current.full_name)
    return { error: "invalid", message: "ชื่อไม่ตรงกับผู้จอง" };

  const now = bangkokNow();
  const update = (fields: Record<string, string>) =>
    db.from("bookings").update(fields).eq("id", current.id).select(ROW_COLUMNS).single();
  let res = await update({ end_time: now.time, status: "checked_out" });
  // 23514 = check_violation: the status column may not allow "checked_out"; shortening end_time is enough.
  if (res.error?.code === "23514") res = await update({ end_time: now.time });
  if (res.error) return dbFail("checkout/update", res.error);
  return { booking: toBooking(res.data as BookingRow) };
}
