# Lab Booking Assistant

Build a simple single-page chat web app that connects to my AI agent on Botnoi via API.

## UI (Thai language)

- One page only: a chat box in the center of the screen.

- Header: "ผู้ช่วยจองห้องแล็บ"

- Message bubbles: user on the right, bot on the left.

- Text input at the bottom with a send button (Enter to send).

- Show a "กำลังพิมพ์..." indicator while waiting for the reply.

- Show a friendly error message if the API call fails.

- Clean, minimal, mobile-friendly design.

## API connection

- Create a backend function (Supabase Edge Function) called "chat" that:

  1. Receives { message, userId } from the frontend

  2. Sends the message to the Botnoi API

  3. Returns the bot's reply text to the frontend

- Store the Botnoi API key as a secret. Never put it in frontend code.

- Generate a random userId once and keep it in the browser so the bot remembers the conversation.

## Botnoi API details

Endpoint: [วาง URL จากหน้า Developer API]

Method: POST

Headers: [วาง header เช่น Authorization]

Request body example: [วางตัวอย่าง JSON]

Response example: [วางตัวอย่าง JSON]

No database, no login, no other pages.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/d69a514e-87bf-571e-86c6-a41212441af1).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
