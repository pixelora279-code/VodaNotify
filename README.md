# VodaNotify by PIXELORA

A privacy-conscious notification dashboard prototype for Android wallet transaction alerts.

## Status
This repository contains a web dashboard prototype and an initial Supabase schema. It is **not yet a production financial notification system**. It does not connect to Vodafone Cash, verify transactions, or include a compiled Android APK.

## Stack
- React + Vite dashboard
- Supabase Auth, Postgres and Realtime (integration to be configured)
- Android companion app (planned)

## Run locally
```bash
npm install
cp .env.example .env
npm run dev
```

Set the Supabase project URL and publishable/anon key in `.env` only after configuring Row Level Security. Never put a Supabase service-role key, wallet PIN, OTP, or banking credentials in the browser.

## Planned milestones
1. Secure tenant-aware authentication and owner isolation.
2. Admin-managed, single-use invitations and subscription status using server-side validation.
3. Android companion app with explicit notification-listener consent and minimal data collection.
4. Realtime dashboard and multi-device testing.
5. Security, Android policy, and reliability review before real-world use.

## Important
SMS and app notifications are informational signals, not authoritative proof that money moved. Reconcile financial activity using an official source. Android notification/SMS access is permission- and policy-sensitive; Google Play approval is not guaranteed.
