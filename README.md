# Guardian Angel Online Booking

Online coach booking for Guardian Angel (Nairobi - Busia and more). Search a route, pick a seat on the 49-seat coach, enter passenger details, then pay by M-Pesa from the live chat.

## What is set up

- Routes: Nairobi to Busia and back is Guardian's own service, one class (Normal), KES 2,250 per seat. The other 136 routes and the 280-town destination list were copied from the ENA / Easy / Mash catalogue so the From and To lists are complete. **Check every fare and departure time in `/admin.html` before going live**: those fares are from the other companies, and every route starts with the Nairobi-Busia times (06:30, 08:00, 10:00, 19:30, 20:30, 21:30, 22:00).
- Departures every day at 06:30 AM, 08:00 AM, 10:00 AM, 07:30 PM, 08:30 PM, 09:30 PM and 10:00 PM, 49 seats each. Edit routes, fares and times in `/admin.html`.
- Seat map: 12 rows of 2 + 2 seats, a fifth seat (49) at the back, Door and Driver marked. Booked seats show as taken; free seats always show as free.
- Boarding points in Nairobi: Railways Godowns (Haile Selassie Avenue) and River Road opp. Barclays Bank (View Plaza). Change them in `TOWN_POINTS` in `server.js`.
- Payments: HashBack automatic STK (4 HashPay accounts), GiftedPay and LipaWin automatic STK (set GIFTEDPAY_API_KEY, or LIPAWIN_API_KEY and LIPAWIN_BUSINESS_ID; the M-Pesa account number on the prompt is set in Admin Settings), PayBuddy manual STK, Paybill/Till details, on-duty / off-duty switch, Telegram alerts, AI booking assistant (Gemini), customer live chat and agent console.
- Contact details in the footer (`public/index.html`) come from the details you shared. Check and edit them.

## Hosting configuration

Set these environment variables in the Node hosting service:

- `MONGODB_URI` — MongoDB connection string. Required for persistent bookings, routes, schedules, payment settings and chat history.
- `MONGODB_DB` — database name; defaults to `guardianangel` (use a NEW database so Guardian Angel data stays separate from other sites).
- `AGENT_PASSWORD` — strong password for both `/admin.html` and `/agent.html`.
- `GEMINI_API_KEY` — optional; required only if enabling the AI assistant in Admin Settings.
- `PORT` is supplied by the hosting platform.

Install with `npm install`; start with `npm start`.

## Admin setup

1. Open `/admin.html` and sign in with `AGENT_PASSWORD`.
2. Save Guardian Angel's official global payment details and choose the required payment workflow.
3. Add only verified Guardian Angel routes and fares.
4. Add actual departures and the real seat capacity for each bus.
5. If Gemini is configured, enable and test the AI assistant using Guardian Angel's verified rules.
6. Open `/agent.html` to answer customers, send payment details, record actual STK initiation, verify payment and issue tickets.

## Payment and ticket safety

- A customer booking is pending payment until verified.
- The system does not claim an STK Push was sent unless an authorized agent explicitly records that they initiated it.
- A ticket is issued only after an authorized agent confirms payment verification.
- Never request or store a customer's M-Pesa PIN.
- Do not enter another operator's payment details or route data. Guardian Angel must use its own verified settings.

## Important launch requirements

The repository does not contain verified Guardian Angel routes, fares, departure times, seat layouts, official payment details, MongoDB credentials or Gemini key. These must be configured before accepting live bookings. Without `MONGODB_URI`, the server can run in temporary in-memory mode, but records will not survive a restart. No live payment provider API or STK Push API has been connected in this build.

## v1.2 – updates ported from ENA Coach / Easy Coach

- **Booking card in chat**: seat, status (Booked / Paid), Boarding and Dropping, reference and total, shown as a card instead of a plain "Booking request" bubble. Customers choose *Office* or *Stage* for boarding and dropping at checkout.
- **Automatic M-Pesa STK (HashPay)**: choose "Automatic M-Pesa STK" in `/admin.html`. The customer gets a payment card in chat, enters their M-Pesa number and taps Pay. The ticket is issued only after HashPay's signed webhook is verified (account, amount, phone, no duplicates). Set the webhook address in HashPay to `https://YOUR-SITE/api/hashpay/webhook`. Failed, cancelled and timed-out payments are reported to the customer.
- **Backup STK**: in `/agent.html`, "⚡ Send backup STK card" gives the customer a fresh automatic card when the normal route is delayed.
- **Bill details** panel for agents (amount, customer number, paybill/account with Copy buttons).
- **Phone notifications** (Web Push): set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`.
- **Professional chat start**: new chats open with a courteous welcome; the AI greets professionally and stays silent on simple "ok" / "thanks".
- Environment variables are listed in `.env.example`. Run `npm install` (adds `web-push`).
