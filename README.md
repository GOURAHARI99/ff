# WIPEOUT Season 2 tournament site

## Run locally

```sh
npm install
npm run dev
```

## Organizer panel

Open **Admin** on the site. The default access code is `wipeout` (change it in Payment QR). From the panel you can:

- read every answer on a registration, including the payment screenshot
- edit form labels, squad size, and extra questions
- upload a payment QR or set a UPI ID and entry fee
- award points and kills, which show on the public points table

Registrations, the QR, and points stay in this browser's local storage only. There is no shared server, so the panel only sees entries created in the same browser. Connect a backend before taking real signups.

An optional `VITE_UPI_ID` in `.env.local` seeds the UPI field the first time settings are created.
