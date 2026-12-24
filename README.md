# AvailCore — frontend

AvailCore is a home-service booking marketplace for Bangladesh: customers discover and book vetted pros, providers manage requests, services and earnings, and admins keep the marketplace healthy. This folder contains the complete Next.js frontend.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
# or
npm run build && npm run start
```

Create `.env` from `.env.example` (already present): `NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1`, `NEXT_PUBLIC_AUTH_URL=http://localhost:5000`, optional `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`.

Auth, image upload and checkout call the AvailCore API first and fall back to the **local-demo data layer** when the API is unreachable or Stripe/ImgBB keys are not set on the server. So the UI still works without a backend, but real email OTP, ImgBB uploads and Stripe PaymentIntents need `server` running with keys configured.

## Demo accounts

| Role | Email | Password | Notes |
| --- | --- | --- | --- |
| Customer | `customer@availcore.com` | `Demo@1234` | Nusrat Jahan — bookings, payments, refunds |
| Provider | `provider@availcore.com` | `Demo@1234` | Rafiq Hasan (Fixwell Home Services) — services, requests, earnings |
| Admin (full) | `admin@availcore.com` | `Admin@1234` | All admin mutations enabled |
| Admin (read-only) | `demo-admin@availcore.com` | `Demo@1234` | Every screen, all mutations disabled and rejected at the data layer |
| 2FA account | `twofactor@availcore.com` | `Demo@1234` | TOTP secret `JBSWY3DPEHPK3PXP`; a demo authenticator code is shown on the verify screen |
| Blocked account | `jahid@example.com` | `Demo@1234` | Shows the blocked-account flow |
| Google demo | `google@availcore.com` | — | "Continue with Google" button runs the full navigation → callback → error-page flow |
| Seeded Admin | `availcore.admin@gmail.com` | `As1234567890` | Full admin |
| Seeded Provider | `availcore.provider@gmail.com` | `As1234567890` | AvailCore Home Services — 4 seeded services |
| Seeded Customer | `availcore.customer@gmail.com` | `As1234567890` | Customer workspace — 4 seeded bookings |

The sign-in screen also has one-click demo buttons for each role. The buttons send only `{ role }` to `POST /auth/demo-login`; the backend logs in with the seeded credentials stored in `server/.env` (`DEMO_*`) and sets the session cookies. Every new registration is a **Customer**; admins can promote users later. Passwords and emails can be edited from **Dashboard → Profile** and **Security**.

When SMTP is configured on the server, verification and password-reset codes are emailed using branded templates. If email delivery is unavailable in non-production, the code is shown in a "Development fallback code" card on the relevant screen. Codes expire after 10 minutes.

## Local-demo data layer

- State lives in `localStorage` under `availcore.db.v1`; the session is `availcore.session.v1` plus the `availcore_session` cookie (read by `proxy.ts` and the auth pages).
- The seed data, all business rules and every mutation live in `lib/seed.ts` and `lib/db.ts`: booking status flow `PENDING → ACCEPTED → PAID → COMPLETED` (with `REJECTED`/`CANCELLED` as terminal states), overlap protection for providers, payment verification only after a simulated webhook, 24-hour paid cancellation → refund `REQUESTED` → admin marks it done, blocked-user enforcement, and read-only rejection for the demo admin.
- Tabs stay in sync through the `storage` event.
- **Reset everything:** clear the site's localStorage (or run `localStorage.clear()` in the console) and reload. The seed database is recreated.
- `lib/api.ts` is the typed API client for auth, uploads and Stripe PaymentIntents. Auth forms sync API users into the local workspace (`syncRemoteUser`) so dashboards render immediately.
- Provider service photos and profile photos support drag-and-drop upload through `POST /uploads/image` (ImgBB), while keeping the URL field as a fallback.
- Checkout calls `POST /payments/create-intent`, renders the Stripe Payment Element and verifies the result with `POST /payments/confirm-intent`. If Stripe is not configured (503) or the API is offline, the labelled local sandbox card form is used.
- Auth route handlers under `app/api/v1/auth/*` remain as the local API contract. `NEXT_PUBLIC_API_URL` / `NEXT_PUBLIC_AUTH_URL` in `.env` point at the Express server.

## Routes

- **Public:** `/`, `/services`, `/services/[id]`, `/why-seatnest`, `/how-it-works`, `/about`, `/terms`, `/privacy`, `/contact`, `/auth/error`, `/403`, not-found
- **Auth:** `/login`, `/register`, `/verify-email`, `/verify-totp`, `/forgot-password`, `/verify-reset-otp`, `/reset-password`, `/auth/google/callback`
- **Shared dashboard:** `/dashboard`, `/dashboard/profile`, `/dashboard/security`
- **Customer:** `/dashboard/customer`, `bookings`, `bookings/[id]`, `payments`, `payment/checkout/[id]`, `payment/success`, `payment/fail`, `payment/cancel`
- **Provider:** `/dashboard/provider`, `bookings`, `services`, `services/new`, `services/[id]`, `earnings`
- **Admin:** `/dashboard/admin`, `users`, `services`, `bookings`, `payments`

`proxy.ts` protects `/dashboard/*` (redirecting to `/login?next=<relative path>`), bounces signed-in users away from auth pages, and only accepts single-slash relative `next` destinations. Role areas are enforced client-side: visiting another role's dashboard renders `/403`.

## Design system

- **Theme:** cobalt blue identity on a cool "paper" canvas in light mode and deep navy blueprint panels in dark mode. Theme is stored in `localStorage` (`availcore.theme`) and applied as `.dark` on `<html>` by an inline head script, so there is no flash. Toggle it from the navbar or dashboard header.
- **Type:** Bricolage Grotesque (display), Manrope (body), IBM Plex Mono (labels, numbers, references) via `next/font`.
- **Utilities:** blueprint grids, corner ticks, ruled dividers, `nums` tabular numerals and status/badge tones live in `app/globals.css`. Tokens are defined once and consumed through Tailwind's `@theme inline`.
- **Components:** the UI kit in `components/ui` covers buttons, inputs/selects, cards, modals/confirm dialogs, badges, tabs, skeletons, empty and error states, and toasts (Sonner). Charts use Recharts.
- **States:** every data view has a loading skeleton, an empty state with a next action, and an error state with retry. Forms use React Hook Form + Zod with errors under the fields and disabled submits while sending. Destructive actions always go through a confirmation dialog. Tables collapse into cards on mobile, and the dashboard sidebar becomes a drawer.
- **Responsive:** verified down to a 360px viewport (350px content width) with no horizontal page overflow.

## Project structure

```
app/            routes, layouts, API contract handlers, globals.css
components/     ui kit, auth forms, public shell, dashboard screens (customer/provider/admin)
context/        AuthContext (session, reset flow, 2FA pending state), DataContext (local db)
lib/            api.ts (API client), db.ts (data layer + rules + remote sync), seed.ts, format.ts, totp.ts, validation schemas, nav config
types/          shared domain types
proxy.ts        route guard
public/images/  category imagery
```

## Tech stack

Next.js 16.5.3 (App Router, `cacheComponents`, `partialPrefetching`), React 19, TypeScript, Tailwind CSS v4, React Hook Form, Zod, TanStack Query, Sonner, Recharts, lucide-react, `@stripe/stripe-js`, `@stripe/react-stripe-js`.

## Images

Category photos in `public/images/` are generic royalty-free home-service imagery used for the local demo.

## Notes

- Real Stripe PaymentIntents, ImgBB uploads and SMTP email require keys in `server/.env`. Without them, payments, uploads and email codes fall back to clearly labelled local/demo behaviour. Google sign-in remains a demo flow.
