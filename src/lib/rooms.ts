export type RoomStatus = "available" | "occupied";
export type Room = {
  id: string;
  name: string;
  capacity: number;
  status: RoomStatus;
  equipment?: string | null;
};
/** A booking holds only who booked and which room. The room stays occupied until checkout. */
export type Booking = {
  id: number;
  room_id: number;
  full_name: string;
};

/**
 * Database row. date / start_time / end_time are filled by the server (today, now, end of day)
 * because the table requires them; they only decide whether the booking is still in effect.
 */
export type BookingRow = Booking & {
  date: string; // YYYY-MM-DD
  start_time: string; // HH:MM:SS
  end_time: string;
  status: string | null;
};

export const END_OF_DAY = "23:59:59";

// Shown only when the database cannot be reached; labelled as sample data in the UI.
export const demoRooms: Room[] = [
  { id: "101", name: "ห้องแล็บ 101", capacity: 24, status: "available" },
  { id: "102", name: "ห้องแล็บ 102", capacity: 30, status: "occupied" },
  { id: "103", name: "ห้องแล็บ 103", capacity: 20, status: "available" },
  { id: "104", name: "ห้องแล็บ 104", capacity: 24, status: "available" },
  { id: "105", name: "ห้องแล็บ 105", capacity: 30, status: "occupied" },
  { id: "106", name: "ห้องแล็บ 106", capacity: 20, status: "available" },
];

export function roomPresentation(status: RoomStatus) {
  return status === "occupied"
    ? { label: "ไม่ว่าง", className: "room-occupied" }
    : { label: "ว่าง", className: "room-available" };
}

/** Current date (YYYY-MM-DD) and time (HH:MM:SS) in Thailand, regardless of server timezone. */
export function bangkokNow(now = new Date()) {
  const p: Record<string, string> = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Bangkok",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  return {
    date: `${p["year"]}-${p["month"]}-${p["day"]}`,
    time: `${p["hour"]}:${p["minute"]}:${p["second"]}`,
  };
}

/** Normalise "9:00", "09:00" or "09:00:00" to "HH:MM:SS" so string comparison orders correctly. */
export function normTime(t: string) {
  const [h = "0", m = "0", s = "0"] = t.split(":");
  return [h, m, s].map((x) => x.padStart(2, "0")).join(":");
}

export function isActiveBooking(b: Pick<BookingRow, "status">) {
  const s = b.status?.toLowerCase();
  return s !== "cancelled" && s !== "checked_out";
}

/** True while a booking holds its room: active, today, and between its start and (checkout or end of day). */
export function isCurrentBooking(b: BookingRow, date: string, time: string) {
  const t = normTime(time);
  return (
    isActiveBooking(b) && b.date === date && normTime(b.start_time) <= t && t < normTime(b.end_time)
  );
}

export function toBooking({ id, room_id, full_name }: BookingRow): Booking {
  return { id, room_id, full_name };
}
