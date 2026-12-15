# Lowkey — investor app (PWA)

Installable web app for Lowkey Family members: portfolio net of MF and carry, deals ("The Table"), Intel, events, achievements, and an admin panel for Consigliere/Don.

- Frontend: React + Vite, deployed on Vercel
- Backend: Supabase project `Lowkey APP` (Postgres + RLS, email OTP sign-in, Edge Function `notify` for Web Push)
- `.env.production` holds only public values (Supabase URL, publishable key, VAPID public key)
