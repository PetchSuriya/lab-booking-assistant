import { describe, expect, it } from "vitest";
import { roomPresentation } from "../lib/rooms";

describe("room availability", () => {
  it("marks an unavailable room with the red occupied appearance", () => {
    expect(roomPresentation("occupied")).toEqual({ label: "ไม่ว่าง", className: "room-occupied" });
  });
  it("removes the occupied appearance when a room becomes available", () => {
    expect(roomPresentation("available")).toEqual({ label: "ว่าง", className: "room-available" });
  });
});

import { bangkokNow, isCurrentBooking, normTime, toBooking, type BookingRow } from "../lib/rooms";

const b = (o: Partial<BookingRow>): BookingRow => ({
  id: 1,
  room_id: 1,
  full_name: "x",
  date: "2026-12-15",
  start_time: "09:00:00",
  end_time: "23:59:59",
  status: "confirmed",
  ...o,
});

describe("booking helpers", () => {
  it("uses Thai time regardless of server timezone", () => {
    expect(bangkokNow(new Date("2026-12-14T18:30:00Z"))).toEqual({
      date: "2026-12-15",
      time: "01:30:00",
    });
  });
  it("normalises short times", () => {
    expect(normTime("9:05")).toBe("09:05:00");
  });
  it("keeps a room occupied from booking until checkout or end of day", () => {
    expect(isCurrentBooking(b({}), "2026-12-15", "18:00:00")).toBe(true);
    expect(isCurrentBooking(b({}), "2026-12-15", "08:59:59")).toBe(false);
    expect(isCurrentBooking(b({}), "2026-12-16", "10:00:00")).toBe(false);
    expect(isCurrentBooking(b({ end_time: "10:00:00" }), "2026-12-15", "10:00:00")).toBe(false);
    expect(isCurrentBooking(b({ status: "checked_out" }), "2026-12-15", "10:00:00")).toBe(false);
    expect(isCurrentBooking(b({ status: "cancelled" }), "2026-12-15", "10:00:00")).toBe(false);
  });
  it("exposes only who booked and which room", () => {
    expect(toBooking(b({}))).toEqual({ id: 1, room_id: 1, full_name: "x" });
  });
});
