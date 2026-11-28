# WIPEOUT Presents Free Fire Tournament — Season 2

Esports tournament registration, live Booyah standings, embedded PDF Rule Book viewer, and Supabase-powered Admin Command Console.

## Run Locally

```sh
npm install
npm run dev
```

## Connect Supabase (Auth, Database & PDF Storage)

1. Create a Supabase project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in your Supabase dashboard and run [`supabase/schema.sql`](./supabase/schema.sql).
   - Creates `public.wipeout_settings` and `public.wipeout_registrations` with Row Level Security.
   - Creates the `wipeout-assets` public storage bucket for Rule Book PDFs, Payment QRs, Posters, and Payment Screenshots.
3. Go to **Authentication -> Users -> Add user** and create your organizer email & password.
4. Copy `.env.example` to `.env.local` and set:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```
   *(Or click **Admin -> Configure Supabase** directly in the UI to save your URL and Anon Key.)*

## Admin Console Features

- **Supabase Auth Login** (email + password, password reset, password update, optional `VITE_ADMIN_EMAILS` restriction).
- **Squads & Points Table**: filter squads, inspect payment screenshots in lightbox, assign slot tags, award Booyahs, kills, and points, export CSV.
- **Rule Book PDF**: upload a `.pdf` rule book (stored in Supabase Storage or IndexedDB fallback) and view/download it directly in the public UI.
- **Hero & Arena Branding**: customize `WIPEOUT`, `PRESENTS`, `FREE FIRE TOURNAMENT`, `SEASON 2`, prize pool, maps/schedule, ticker tape, and poster image.
- **Form Builder & Payment QR**: customize squad size, built-in/custom form fields, entry fee, UPI ID, and custom QR image.
