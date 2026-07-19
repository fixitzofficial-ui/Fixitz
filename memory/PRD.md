# FixitZ — Product Requirements Document

## Problem statement
Build a complete full-stack mobile-repair marketplace web app for Jammu,
J&K (India), scalable to multi-city. Theme: orange + black + white with
neon blue/purple accents. Mobile-first, bottom navigation. Features:
splash + success animations, live chat, orders with technician + slot
assignment, e-commerce shop, wallet, coupons, refer & earn, notifications,
admin panel, technician panel, legal pages.

Original admin credentials: coralreaf.live.in@gmail.com, kernirahul81@gmail.com,
kernirahul811@gmail.com — password `nanukerniK123*@`.

## Personas
- **User** — a resident of Jammu booking a mobile repair or shopping accessories.
- **Technician** — a field engineer receiving assigned repair jobs.
- **Admin** — operations owner managing catalog, orders, technicians, coupons, chats.

## Architecture
- Backend: FastAPI single-file `server.py` with JWT auth, MongoDB via motor.
- Frontend: React (CRA + Tailwind + shadcn base + framer-motion + recharts + sonner).
- Payments: mock-mode by default; Razorpay hookable via `RAZORPAY_KEY_ID/SECRET`.
- Live chat: 3-second HTTP polling.
- Image upload: base64 in DB (admin brand/product uploads).

## Implemented (2026-02)
- Auth: register / login / Google-demo / JWT / role gating; 3 admins auto-seeded on first boot.
- Splash screen with neon glow + speed-line animation; Order Confirmed success screen.
- Home dashboard: hero + wallet chip + notifications, model search, quick tiles, offers, order tracker, popular products.
- Repair flow: Brand → Model → Issue → Book (slot, address, coupon, wallet, payment).
- Shop: category filter, search, wishlist, add-to-cart, product detail, cart checkout.
- Orders: list + detail with status timeline, technician, slot, address, item summary.
- Profile: wallet (with top-up + txn history), wishlist, addresses, coupons, refer & earn, notifications.
- Legal pages: refund, terms, privacy, help, contact.
- Live chat FAB with real-time (polling) user↔admin conversation.
- Admin panel: dashboard (KPIs + chart), orders (assign tech + slot + status), users, technicians (create), chats inbox (reply + end), coupons CRUD, catalog CRUD (brands / models / issues / products) with base64 image upload.
- Technician panel: assigned orders, update status, edit slot, contact.
- Notifications: server-side generated for order updates, referral rewards.
- Referrals: unique code + ₹100 wallet credit on friend's first completed repair.
- COD ₹100 advance flow: order total, advance paid, amount due tracked; blocks COD without advance.

## P0 (essential and done)
- Full user flow (repair + shop)
- Admin control on orders / catalog / chats
- Auth
- Chat
- Wallet, coupons, referrals

## P1 backlog
- Real Razorpay checkout (keys pending from user)
- Emergent-managed Google OAuth (currently demo prompt)
- Emergent object storage for images (currently base64)
- SMS / email notifications
- SEO (meta tags, sitemap, clean URLs are already used)
- Multi-city (schema-ready)
- WebSocket-based chat (currently polling)
- Push notifications

## Files of note
- `/app/backend/server.py`
- `/app/frontend/src/App.js`
- `/app/frontend/src/pages/*.js`
- `/app/frontend/src/components/*.js`
- `/app/memory/test_credentials.md`
