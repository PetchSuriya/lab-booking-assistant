import { createFileRoute } from "@tanstack/react-router";
import { checkApiKey, failResponse, json, readJson } from "../../lib/api.server";
import { bookRoom, createBookingInput } from "../../lib/booking.server";

// POST /api/bookings — book a room.
export const Route = createFileRoute("/api/bookings")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = checkApiKey(request);
        if (denied) return denied;
        const body = await readJson(request, createBookingInput);
        if ("response" in body) return body.response;
        const r = await bookRoom(body.data);
        return "error" in r ? failResponse(r) : json({ ok: true, ...r }, 201);
      },
    },
  },
});
