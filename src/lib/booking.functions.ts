import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  bookRoom,
  createBookingInput,
  dateSchema,
  getRoomBookings,
  getRoomsWithBookings,
} from "./booking.server";

/** All rooms, with status = occupied if an active booking covers the current Thai time. */
export const listRooms = createServerFn({ method: "GET" }).handler(async () => {
  const r = await getRoomsWithBookings();
  if ("error" in r) return r;
  return { rooms: r.rooms.map(({ bookings: _bookings, ...room }) => room) };
});

/** Active bookings for one room on one date (defaults to today in Thailand). */
export const listBookings = createServerFn({ method: "GET" })
  .validator((d) =>
    z.object({ roomId: z.coerce.number().int(), date: dateSchema.optional() }).parse(d),
  )
  .handler(({ data }) => getRoomBookings(data.roomId, data.date));

export const createBooking = createServerFn({ method: "POST" })
  .validator((d) => createBookingInput.parse(d))
  .handler(({ data }) => bookRoom(data));
