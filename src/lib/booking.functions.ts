import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  bookRoom,
  checkoutRoom,
  createBookingInput,
  getRoomBooking,
  getRoomsWithBookings,
} from "./booking.server";

/** All rooms, with status = occupied while a booking holds the room. */
export const listRooms = createServerFn({ method: "GET" }).handler(async () => {
  const r = await getRoomsWithBookings();
  if ("error" in r) return r;
  return { rooms: r.rooms.map(({ booking: _booking, ...room }) => room) };
});

/** Who holds one room right now (null when free). */
export const currentBooking = createServerFn({ method: "GET" })
  .validator((d) => z.object({ roomId: z.coerce.number().int() }).parse(d))
  .handler(({ data }) => getRoomBooking(data.roomId));

export const createBooking = createServerFn({ method: "POST" })
  .validator((d) => createBookingInput.parse(d))
  .handler(({ data }) => bookRoom(data));

/** Leave a room from the web page: the booker's name must match. */
export const checkout = createServerFn({ method: "POST" })
  .validator((d) =>
    z
      .object({ roomId: z.coerce.number().int(), fullName: z.string().trim().min(1).max(200) })
      .parse(d),
  )
  .handler(({ data }) => checkoutRoom(data));
