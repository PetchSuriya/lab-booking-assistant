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
