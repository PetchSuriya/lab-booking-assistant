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

import { bangkokNow, isOccupiedAt, normTime, timesOverlap, type Booking } from "../lib/rooms";

const b = (o: Partial<Booking>): Booking => ({
  id: 1,
  room_id: 1,
  full_name: "x",
  date: "2026-12-15",
  start_time: "09:00:00",
  end_time: "11:00:00",
  people_count: 1,
  purpose: null,
  status: null,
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
  it("treats back-to-back bookings as not overlapping", () => {
    expect(timesOverlap("09:00", "10:00", "10:00:00", "11:00:00")).toBe(false);
    expect(timesOverlap("09:30", "10:30", "10:00:00", "11:00:00")).toBe(true);
  });
  it("marks a room occupied only during an active booking", () => {
    expect(isOccupiedAt([b({})], 1, "2026-12-15", "10:00:00")).toBe(true);
    expect(isOccupiedAt([b({})], 1, "2026-12-15", "11:00:00")).toBe(false);
    expect(isOccupiedAt([b({ status: "cancelled" })], 1, "2026-12-15", "10:00:00")).toBe(false);
    expect(isOccupiedAt([b({ room_id: 2 })], 1, "2026-12-15", "10:00:00")).toBe(false);
  });
});
