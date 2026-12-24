# AvailCore — Frontend

AvailCore is a full-stack home-service booking marketplace built for Bangladesh (currency in BDT `৳`). Customers discover vetted professionals and book time-bound slots, providers manage service listings and earnings, and admins oversee marketplace health, users, and refunds.

## Live Links

- **Frontend:** https://availcore.vercel.app
- **Backend API:** https://availcoreserver.vercel.app/api/v1
- **API Health Check:** https://availcoreserver.vercel.app/api/v1/health

---

## The Problem

Booking home services (cleaning, plumbing, electrical, AC repair, appliance servicing) is often fragmented:
- **Opaque pricing & unverified pros:** Customers struggle to compare fixed prices, service durations, and covered neighborhoods.
- **Scheduling conflicts:** Manual phone/chat bookings lead to double-booked provider time slots.
- **Unprotected payments:** Paying up front without provider acceptance or clear cancellation/refund rules creates friction on both sides.
- **Lack of operational visibility:** Providers and platform admins lack unified tracking for bookings, payouts, moderation, and exports.

AvailCore solves this with upfront pricing, slot-overlap protection, an **accept-before-pay** booking workflow (`PENDING → ACCEPTED → PAID → COMPLETED`), Stripe-verified payments, 24-hour refund requests, and role-based dashboards.

---

## Roles & Access

| Role | Capabilities |
| --- | --- |
| **Customer** | Browse/filter services, book time slots, pay via Stripe after provider acceptance, cancel (with 24h refund request on paid bookings), view booking timelines & receipts, export bookings/payments CSV. |
| **Provider** | Create/edit/toggle service listings with image uploads, accept or reject booking requests, mark paid bookings completed, track earnings & charts, export services/bookings/earnings CSV. |
| **Admin** | View marketplace KPIs and analytics, manage/block users and promote roles, moderate services, oversee bookings, process refund requests, export users/services/bookings/payments CSV. |
| **Demo Admin (Read-Only)** | Full read access to all admin views with every mutation disabled and rejected at both UI and API layers. |

---

## Admin Login & Demo Accounts

Sign in at [`https://availcore.vercel.app/login`](https://availcore.vercel.app/login) using the **1-click demo buttons** or the credentials below:

| Role | Email | Password | Notes |
| --- | --- | --- | --- |
| **Admin (Full)** | `admin@availcore.com` | `Admin@1234` | Full admin mutations enabled |
| **Admin (Seeded)** | `availcore.admin@gmail.com` | `As1234567890` | Seeded full admin account |
| **Admin (Read-Only)** | `demo-admin@availcore.com` | `Demo@1234` | All screens visible; mutations disabled |
| **Provider** | `provider@availcore.com` | `Demo@1234` | Fixwell Home Services |
| **Customer** | `customer@availcore.com` | `Demo@1234` | Bookings, payments, refunds |
| **2FA Account** | `twofactor@availcore.com` | `Demo@1234` | TOTP 2FA enabled |

---

## Key Features

- **Authentication & Security:** Email/password registration with 6-digit email OTP verification, password reset flow, **QR-code TOTP 2FA** (Google/Microsoft Authenticator compatible), 1-click demo login, and Next.js `proxy.ts` route protection.
- **Service Discovery:** Instant search, category pills, area filter, BDT price bands, sorting, and pagination (`/services`).
- **AI Chatbot Assistant:** Floating homepage/public chat bubble (`ChatWidget`) with **3 free messages for guests** and **unlimited messages when signed in**. Answers auth questions with direct page buttons, builds `/services?...` queries from user preferences without dumping database records, substitutes the nearest available area when an unsupported area is requested, and falls back to local rules when offline.
- **Stripe Checkout & Refunds:** Stripe Payment Element (`@stripe/react-stripe-js`) backed by `POST /payments/create-intent` and `POST /payments/confirm-intent`, with a labelled local sandbox fallback when Stripe keys are not set.
- **Drag-and-Drop Image Uploads:** Profile avatars and service photos upload through `POST /uploads/image` with manual URL fallback.
- **Dashboard Analytics & CSV Export:** Recharts visualizations and formula-injection-safe UTF-8 CSV exports (`ExportButton`) across Customer, Provider, and Admin views.
- **Theme & Responsive UI:** Light/dark mode toggle (flash-free inline script) and responsive layouts down to 360px.

---

## Tech Stack

- **Framework:** Next.js 16.5.3 (App Router, `cacheComponents`, `partialPrefetching`), React 19, TypeScript
- **Styling & UI:** Tailwind CSS v4, `lucide-react`, `sonner`, `recharts`
- **Forms & Data:** React Hook Form, Zod, TanStack Query (`@tanstack/react-query`)
- **Payments & Security:** `@stripe/stripe-js`, `@stripe/react-stripe-js`, `qrcode`, `better-auth`

---

## Design Decision & Why

**Decision:** Dual `httpOnly` cookie + `Authorization: Bearer` token authentication paired with an API-first + `localStorage` fallback layer.

- **Why:** The frontend (`availcore.vercel.app`) and backend (`availcoreserver.vercel.app`) are deployed on separate `.vercel.app` origins, which browsers treat as cross-site due to the Public Suffix List and often block third-party `Set-Cookie` headers. Returning `accessToken` alongside `httpOnly` cookies and sending `Authorization: Bearer` from `lib/api.ts` ensures authenticated requests (such as profile photo uploads and 2FA setup) work reliably across all browsers, while the local fallback keeps demos functional if the API is unreachable.

---

## Local Setup

```bash
cd client
npm install
```

Create `.env` (or update it) with:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
NEXT_PUBLIC_AUTH_URL=http://localhost:5000
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
```

Run the development server or production build:

```bash
npm run dev      # http://localhost:3000
npm run build && npm run start
```
