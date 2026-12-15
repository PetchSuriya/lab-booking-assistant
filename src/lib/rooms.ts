export type RoomStatus = "available" | "occupied";
export type Room = {
  id: string;
  name: string;
  capacity: number;
  status: RoomStatus;
  equipment?: string | null;
};
export type Booking = {
  id: number;
  room_id: number;
  full_name: string;
  date: string; // YYYY-MM-DD
  start_time: string; // HH:MM:SS
  end_time: string;
  people_count: number;
  purpose: string | null;
  status: string | null;
};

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

export function isActiveBooking(b: Pick<Booking, "status">) {
  return b.status?.toLowerCase() !== "cancelled";
}

/** Half-open intervals: a booking ending 10:00 does not clash with one starting 10:00. */
export function timesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string) {
  return normTime(aStart) < normTime(bEnd) && normTime(bStart) < normTime(aEnd);
}

export function isOccupiedAt(bookings: Booking[], roomId: number, date: string, time: string) {
  const t = normTime(time);
  return bookings.some(
    (b) =>
      b.room_id === roomId &&
      b.date === date &&
      isActiveBooking(b) &&
      normTime(b.start_time) <= t &&
      t < normTime(b.end_time),
  );
}
