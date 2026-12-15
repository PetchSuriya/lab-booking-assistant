import { createFileRoute } from "@tanstack/react-router";
import { checkApiKey, failResponse, json } from "../../lib/api.server";
import { dateSchema, getRoomsWithBookings } from "../../lib/booking.server";

// GET /api/rooms?date=YYYY-MM-DD — rooms, their status right now, and bookings on that date.
export const Route = createFileRoute("/api/rooms")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const denied = checkApiKey(request);
        if (denied) return denied;
        const date = new URL(request.url).searchParams.get("date") ?? undefined;
        if (date !== undefined && !dateSchema.safeParse(date).success)
          return json({ ok: false, error: "invalid", message: "date ต้องเป็น YYYY-MM-DD" }, 400);
        const r = await getRoomsWithBookings(date);
        return "error" in r ? failResponse(r) : json({ ok: true, ...r });
      },
    },
  },
});
