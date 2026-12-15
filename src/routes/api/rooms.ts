import { createFileRoute } from "@tanstack/react-router";
import { checkApiKey, failResponse, json } from "../../lib/api.server";
import { getRoomsWithBookings } from "../../lib/booking.server";

// GET /api/rooms — rooms, their status right now, and who booked each occupied room.
export const Route = createFileRoute("/api/rooms")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const denied = checkApiKey(request);
        if (denied) return denied;
        const r = await getRoomsWithBookings();
        return "error" in r ? failResponse(r) : json({ ok: true, ...r });
      },
    },
  },
});
