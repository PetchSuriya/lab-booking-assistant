import { createFileRoute } from "@tanstack/react-router";
import { checkApiKey, failResponse, json, readJson } from "../../lib/api.server";
import { checkoutInput, checkoutRoom } from "../../lib/booking.server";

// POST /api/checkout — leave a room early; the booking in progress ends now.
export const Route = createFileRoute("/api/checkout")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = checkApiKey(request);
        if (denied) return denied;
        const body = await readJson(request, checkoutInput);
        if ("response" in body) return body.response;
        const r = await checkoutRoom(body.data);
        return "error" in r ? failResponse(r) : json({ ok: true, ...r });
      },
    },
  },
});
