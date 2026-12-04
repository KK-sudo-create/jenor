# Jenora Studio – Pipe Cleaner Christmas Tree Workshop (rewrite of jenor-main)

Launch date everywhere: **6 December 2026** (countdown targets 2026-12-06 00:00 UAE time). Tracking/analytics removed.

## Deploy (Vercel)
1. Upload this folder as a Vercel project (do NOT upload `.env` to GitHub; it is already in `.gitignore`).
2. Project Settings → Environment Variables: add every line from `.env`. **`CCAV_MERCHANT_ID` is still empty.** Take it from CCAvenue → Settings → API Keys.
3. Storage tab → add **Upstash Redis** and connect it to the project (adds `KV_REST_API_URL` + `KV_REST_API_TOKEN`). The popup needs this to remember orders.
4. Redeploy, then make a test payment.

## What happens on a successful payment (`api/payment-response.js`)
- Checks status = Success and amount = AED 60.00.
- Saves the order for the popup (emirate + time only, no names).
- Emails the customer (`Order Confirmed…`) and you at jenorastudiodm@gmail.com (`New order received…`) through Gmail. A repeated CCAvenue response for the same order sends nothing twice.
- Redirects to the signed result page.

## Popup ("Someone from Sharjah just enrolled")
Shown on the landing page ~5 s after load, 6.5 s on, then every ~15 s, newest 5 paid orders from the last 30 days. Every successful payment counts, so your test orders appear now. When you go live, set `POPUP_SHOW_FROM=<go-live date/time>` to hide everything before it. If there are no orders, nothing shows.

## Test mode
Use CCAvenue's test keys and set `CCAV_URL=https://test.ccavenue.ae/transaction/transaction.do?command=initiateTransaction`. Live keys use the default live URL.

## Local email preview
`MAIL_DRY_RUN=/tmp/mails.jsonl` writes emails to a file instead of sending.
