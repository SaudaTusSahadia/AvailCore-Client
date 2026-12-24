import { createSeedDb, DB_VERSION } from "@/lib/seed";
import { slugify } from "@/lib/format";
import { generateTotpSecret, verifyTotp } from "@/lib/totp";
import type {
  Booking,
  BookingStatus,
  DbState,
  Payment,
  Role,
  Service,
  ServiceInput,
  ServiceStatus,
  TimelineEvent,
  User,
} from "@/types";

export const DB_KEY = "availcore.db.v1";
export const SESSION_KEY = "availcore.session.v1";
export const SESSION_COOKIE = "availcore_session";

let cache: DbState | null = null;
const listeners = new Set<() => void>();

function persist(state: DbState) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(DB_KEY, JSON.stringify(state));
}

function emit() {
  listeners.forEach((listener) => listener());
}

export function subscribeDb(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function loadDb(): DbState {
  if (typeof window === "undefined") return createSeedDb();
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DbState;
      if (parsed?.version === DB_VERSION && Array.isArray(parsed.users) && Array.isArray(parsed.services)) {
        cache = parsed;
        return cache;
      }
    }
  } catch {
    // Corrupt or inaccessible storage falls back to a clean demo database.
  }
  cache = createSeedDb();
  persist(cache);
  return cache;
}

export function getDb(): DbState {
  return loadDb();
}

/** Drop the in-memory cache and re-read whatever another tab last persisted. */
export function reloadDbFromStorage(): DbState {
  cache = null;
  return loadDb();
}

function readSessionUserId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { userId?: string };
    return parsed.userId ?? null;
  } catch {
    return null;
  }
}

export function isReadOnlySession() {
  if (typeof window === "undefined") return false;
  const userId = readSessionUserId();
  if (!userId) return false;
  const db = loadDb();
  return Boolean(db.users.find((user) => user.id === userId)?.readOnly);
}

/** Local stand-in for server-side authorization. Demo admin is read-only everywhere. */
export function mutateDb<T>(mutator: (draft: DbState) => T): T {
  if (typeof window === "undefined") throw new Error("The demo database is only available in the browser.");
  if (isReadOnlySession()) {
    throw new Error("Demo admin is read-only. Sign in with the full-access admin account to make changes.");
  }
  const draft = structuredClone(loadDb());
  const result = mutator(draft);
  draft.version = DB_VERSION;
  cache = draft;
  persist(draft);
  emit();
  return result;
}

export function resetDemoDb() {
  cache = createSeedDb();
  persist(cache);
  emit();
}

function userById(db: DbState, id: string) {
  return db.users.find((user) => user.id === id);
}

function requireUser(db: DbState, id: string) {
  const user = userById(db, id);
  if (!user) throw new Error("Account not found.");
  if (user.isBlocked) throw new Error("This account has been blocked.");
  return user;
}

function requireAdmin(db: DbState, actorId: string) {
  const actor = requireUser(db, actorId);
  if (actor.role !== "ADMIN") throw new Error("Admin access is required.");
  return actor;
}

function requireProvider(db: DbState, actorId: string) {
  const actor = requireUser(db, actorId);
  if (actor.role !== "PROVIDER") throw new Error("Provider access is required.");
  return actor;
}

/* -------------------------------------------------------------------------- */
/*                                   AUTH                                     */
/* -------------------------------------------------------------------------- */

export function getPublicUser(user: User): User {
  return { ...user, password: undefined, totpSecret: undefined };
}

/**
 * Keeps the local workspace record in sync with a user returned by the real API.
 * Seeded users already share IDs with the backend seed; newly registered accounts
 * are added locally so the dashboard can render their profile and empty workspaces.
 */
export function syncRemoteUser(remote: User): User {
  if (typeof window === "undefined") return getPublicUser(remote);
  const draft = structuredClone(loadDb());
  const incoming: User = {
    ...remote,
    email: remote.email.trim().toLowerCase(),
    password: remote.password,
  };
  const byId = draft.users.findIndex((user) => user.id === incoming.id);
  const byEmail = draft.users.findIndex((user) => user.email.toLowerCase() === incoming.email.toLowerCase());
  const index = byId >= 0 ? byId : byEmail;

  let saved: User;
  if (index >= 0) {
    const existing = draft.users[index]!;
    saved = {
      ...existing,
      ...incoming,
      id: incoming.id,
      password: existing.password ?? incoming.password,
      totpSecret: incoming.totpSecret ?? existing.totpSecret,
    };
    draft.users[index] = saved;
  } else {
    saved = { ...incoming, phone: incoming.phone ?? "", address: incoming.address ?? "", image: incoming.image ?? "" };
    draft.users.push(saved);
  }
  draft.version = DB_VERSION;
  cache = draft;
  persist(draft);
  emit();
  return getPublicUser(saved);
}

/** Mirrors a server-verified Stripe PaymentIntent success into the local dashboard state. */
export function applyRemotePaymentSuccess(
  bookingId: string,
  info: { method?: string; stripeRef?: string; paidAt?: string },
) {
  return mutateDb((db) => {
    const booking = db.bookings.find((item) => item.id === bookingId);
    if (!booking) return null;
    const nowIso = info.paidAt ?? new Date().toISOString();
    const payment = db.payments.find((item) => item.bookingId === booking.id);
    if (payment) {
      payment.status = "PAID";
      payment.method = info.method && info.method !== "-" ? info.method : "Card";
      if (info.stripeRef) payment.stripeRef = info.stripeRef;
      payment.paidAt = nowIso;
      payment.updatedAt = nowIso;
    }
    if (booking.status !== "PAID" && booking.status !== "COMPLETED") {
      booking.status = "PAID";
      pushTimeline(booking, {
        status: "PAID",
        label: "Payment confirmed by Stripe",
        at: nowIso,
        note: "PaymentIntent verified server-side with Stripe before the booking was marked paid.",
      });
    }
    return { booking, payment };
  });
}

/** Mirrors a declined/cancelled Stripe PaymentIntent failure into the local dashboard state. */
export function applyRemotePaymentFailure(bookingId: string) {
  return mutateDb((db) => {
    const booking = db.bookings.find((item) => item.id === bookingId);
    if (!booking || booking.status === "PAID" || booking.status === "COMPLETED") return null;
    const payment = db.payments.find((item) => item.bookingId === booking.id);
    if (payment && payment.status !== "PAID") {
      payment.status = "FAILED";
      payment.updatedAt = new Date().toISOString();
    }
    return { booking, payment };
  });
}

function makeOtp(email: string, purpose: "EMAIL" | "RESET") {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  return {
    key: `${purpose}:${email.toLowerCase()}`,
    record: {
      code,
      purpose,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    },
  };
}

export function registerAccount(input: { name: string; email: string; password: string }) {
  return mutateDb((db) => {
    const email = input.email.trim().toLowerCase();
    if (db.users.some((user) => user.email.toLowerCase() === email)) {
      throw new Error("An account with this email already exists. Try signing in instead.");
    }
    const user: User = {
      id: `u-${crypto.randomUUID().slice(0, 8)}`,
      name: input.name.trim(),
      email,
      password: input.password,
      role: "CUSTOMER",
      phone: "",
      address: "",
      image: "",
      isBlocked: false,
      twoFactorEnabled: false,
      emailVerified: false,
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    const otp = makeOtp(email, "EMAIL");
    db.otps[otp.key] = otp.record;
    return { user: getPublicUser(user), code: otp.record.code };
  });
}

export function createEmailOtp(email: string) {
  return mutateDb((db) => {
    const normalized = email.trim().toLowerCase();
    const user = db.users.find((u) => u.email.toLowerCase() === normalized);
    if (!user) return { code: "" };
    const otp = makeOtp(normalized, "EMAIL");
    db.otps[otp.key] = otp.record;
    return { code: otp.record.code };
  });
}

export function verifyEmailOtp(email: string, code: string) {
  return mutateDb((db) => {
    const normalized = email.trim().toLowerCase();
    const key = `EMAIL:${normalized}`;
    const record = db.otps[key];
    if (!record || record.code !== code.trim() || new Date(record.expiresAt).getTime() < Date.now()) {
      throw new Error("That verification code is incorrect or has expired.");
    }
    const user = db.users.find((u) => u.email.toLowerCase() === normalized);
    if (!user) throw new Error("Account not found.");
    user.emailVerified = true;
    delete db.otps[key];
    return getPublicUser(user);
  });
}

export type LoginResult =
  | { status: "ok"; user: User }
  | { status: "two-factor"; user: User }
  | { status: "unverified"; user: User; code: string };

export function loginWithPassword(email: string, password: string): LoginResult {
  const normalized = email.trim().toLowerCase();
  const found = loadDb().users.find((u) => u.email.toLowerCase() === normalized);
  if (!found || found.password !== password) {
    throw new Error("Incorrect email or password. Please try again.");
  }
  if (found.isBlocked) {
    throw new Error("This account has been blocked. Contact support@availcore.com for help.");
  }
  if (!found.emailVerified) {
    const { code } = createEmailOtp(normalized);
    return { status: "unverified", user: getPublicUser(found), code };
  }
  if (found.twoFactorEnabled) {
    return { status: "two-factor", user: getPublicUser(found) };
  }
  return { status: "ok", user: getPublicUser(found) };
}

export function demoAccountFor(role: Role) {
  const map: Record<Role, string> = {
    CUSTOMER: "u-availcore-customer",
    PROVIDER: "u-availcore-provider",
    ADMIN: "u-availcore-admin",
  };
  const user = userById(loadDb(), map[role]);
  if (!user) throw new Error("Demo account is unavailable.");
  return getPublicUser(user);
}

export function googleDemoAccount() {
  const user = userById(loadDb(), "u-google");
  if (!user) throw new Error("Google demo account is unavailable.");
  return getPublicUser(user);
}

export async function verifyLoginTotp(userId: string, code: string) {
  const user = userById(loadDb(), userId);
  if (!user || !user.totpSecret) throw new Error("Authenticator is not configured for this account.");
  const valid = await verifyTotp(user.totpSecret, code);
  if (!valid) throw new Error("That code is not valid. Open your authenticator app and try again.");
  return getPublicUser(user);
}

export function requestPasswordReset(email: string) {
  return mutateDb((db) => {
    const normalized = email.trim().toLowerCase();
    const user = db.users.find((u) => u.email.toLowerCase() === normalized);
    if (!user) return { code: undefined };
    const otp = makeOtp(normalized, "RESET");
    db.otps[otp.key] = otp.record;
    return { code: otp.record.code };
  });
}

function assertResetOtp(db: DbState, email: string, otp: string) {
  const normalized = email.trim().toLowerCase();
  const key = `RESET:${normalized}`;
  const record = db.otps[key];
  if (!record || record.code !== otp.trim() || new Date(record.expiresAt).getTime() < Date.now()) {
    throw new Error("That reset code is incorrect or has expired.");
  }
  return { key, user: db.users.find((u) => u.email.toLowerCase() === normalized) };
}

export function verifyResetOtpOnly(email: string, otp: string) {
  const db = loadDb();
  const { user } = assertResetOtp(db, email, otp);
  if (!user) throw new Error("Account not found.");
  return true;
}

export function resetPasswordWithOtp(input: { email: string; otp: string; newPassword: string }) {
  return mutateDb((db) => {
    const { key, user } = assertResetOtp(db, input.email, input.otp);
    if (!user) throw new Error("Account not found.");
    user.password = input.newPassword;
    delete db.otps[key];
    return true;
  });
}

export function changeAccountPassword(userId: string, currentPassword: string, newPassword: string) {
  return mutateDb((db) => {
    const user = requireUser(db, userId);
    if (user.password !== currentPassword) throw new Error("Your current password is incorrect.");
    if (currentPassword === newPassword) throw new Error("Choose a new password that is different from your current one.");
    user.password = newPassword;
    return true;
  });
}

export function updateAccountProfile(
  userId: string,
  patch: Pick<User, "name" | "image" | "phone" | "address">,
) {
  return mutateDb((db) => {
    const user = requireUser(db, userId);
    user.name = patch.name.trim();
    user.image = patch.image.trim();
    user.phone = patch.phone.trim();
    user.address = patch.address.trim();
    return getPublicUser(user);
  });
}

export function beginTotpSetup(userId: string) {
  return mutateDb((db) => {
    const user = requireUser(db, userId);
    if (user.twoFactorEnabled) throw new Error("Two-factor authentication is already on.");
    const secret = generateTotpSecret();
    db.totpPending[userId] = secret;
    return { secret };
  });
}

export async function confirmTotpSetup(userId: string, code: string) {
  const secret = loadDb().totpPending[userId];
  if (!secret) throw new Error("Your setup session has expired. Start again.");
  const valid = await verifyTotp(secret, code);
  if (!valid) throw new Error("That code did not match. Check your authenticator and try again.");
  return mutateDb((db) => {
    const user = requireUser(db, userId);
    user.twoFactorEnabled = true;
    user.totpSecret = secret;
    delete db.totpPending[userId];
    return getPublicUser(user);
  });
}

export async function disableTotpForUser(userId: string, code: string) {
  const user = requireUser(loadDb(), userId);
  if (!user.twoFactorEnabled || !user.totpSecret) throw new Error("Two-factor authentication is already off.");
  const valid = await verifyTotp(user.totpSecret, code);
  if (!valid) throw new Error("That code is not valid. Try again.");
  return mutateDb((db) => {
    const target = requireUser(db, userId);
    target.twoFactorEnabled = false;
    target.totpSecret = undefined;
    return getPublicUser(target);
  });
}

/* -------------------------------------------------------------------------- */
/*                                  BOOKINGS                                  */
/* -------------------------------------------------------------------------- */

const BUSY_STATUSES: BookingStatus[] = ["ACCEPTED", "PAID"];

export function bookingEnd(booking: Pick<Booking, "scheduledAt" | "duration">) {
  return new Date(new Date(booking.scheduledAt).getTime() + booking.duration * 60000);
}

export function findOverlap(
  db: Pick<DbState, "bookings">,
  providerId: string,
  scheduledAt: string,
  duration: number,
  excludeBookingId?: string,
) {
  const start = new Date(scheduledAt).getTime();
  const end = start + duration * 60000;
  return db.bookings.find((booking) => {
    if (booking.id === excludeBookingId) return false;
    if (booking.providerId !== providerId) return false;
    if (!BUSY_STATUSES.includes(booking.status)) return false;
    const otherStart = new Date(booking.scheduledAt).getTime();
    const otherEnd = otherStart + booking.duration * 60000;
    return start < otherEnd && otherStart < end;
  });
}

function nextBookingRef(db: DbState) {
  const highest = db.bookings.reduce((max, booking) => {
    const n = Number(booking.ref.replace(/\D/g, ""));
    return Number.isFinite(n) ? Math.max(max, n) : max;
  }, 2400);
  return `AC-${highest + 1}`;
}

export function createBooking(input: {
  customerId: string;
  serviceId: string;
  scheduledAt: string;
  address: string;
  notes?: string;
}) {
  return mutateDb((db) => {
    const customer = requireUser(db, input.customerId);
    if (customer.role !== "CUSTOMER") throw new Error("Only customer accounts can book a service.");
    if (!customer.phone.trim()) throw new Error("Add a phone number to your profile before booking.");
    if (!input.address.trim()) throw new Error("Add the service address before booking.");
    const service = db.services.find((item) => item.id === input.serviceId);
    if (!service) throw new Error("This service no longer exists.");
    if (service.status !== "ACTIVE") throw new Error("This service is currently unavailable.");
    const provider = requireUser(db, service.providerId);
    if (provider.isBlocked) throw new Error("This provider is currently unavailable.");
    const when = new Date(input.scheduledAt);
    if (Number.isNaN(when.getTime()) || when.getTime() <= Date.now()) {
      throw new Error("Choose a date and time in the future.");
    }
    const nowIso = new Date().toISOString();
    const booking: Booking = {
      id: `b-${crypto.randomUUID().slice(0, 8)}`,
      ref: nextBookingRef(db),
      customerId: customer.id,
      providerId: service.providerId,
      serviceId: service.id,
      categoryId: service.categoryId,
      serviceTitle: service.title,
      serviceImage: service.image,
      providerName: provider.businessName ?? provider.name,
      customerName: customer.name,
      customerPhone: customer.phone,
      scheduledAt: when.toISOString(),
      duration: service.duration,
      address: input.address.trim(),
      notes: input.notes?.trim() ?? "",
      amount: service.price,
      status: "PENDING",
      createdAt: nowIso,
      updatedAt: nowIso,
      timeline: [{ status: "CREATED", label: "Booking requested", at: nowIso }],
    };
    db.bookings.push(booking);
    const paymentCount = db.payments.length + 1;
    db.payments.push({
      id: `p-${booking.id}`,
      ref: `PAY-${9100 + paymentCount}`,
      bookingId: booking.id,
      customerId: customer.id,
      providerId: service.providerId,
      amount: booking.amount,
      status: "PENDING",
      method: "—",
      stripeRef: "",
      refundState: "NONE",
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    return booking;
  });
}

function pushTimeline(booking: Booking, event: TimelineEvent) {
  booking.timeline.push(event);
  booking.updatedAt = event.at;
}

export function acceptBooking(bookingId: string, providerId: string) {
  return mutateDb((db) => {
    const provider = requireProvider(db, providerId);
    const booking = db.bookings.find((b) => b.id === bookingId);
    if (!booking) throw new Error("Booking not found.");
    if (booking.providerId !== provider.id) throw new Error("You can only manage your own bookings.");
    if (booking.status !== "PENDING") throw new Error("Only pending requests can be accepted.");
    const overlap = findOverlap(db, provider.id, booking.scheduledAt, booking.duration, booking.id);
    if (overlap) {
      throw new Error(`This job overlaps with ${overlap.ref} (${overlap.serviceTitle}). You cannot take overlapping bookings.`);
    }
    booking.status = "ACCEPTED";
    pushTimeline(booking, {
      status: "ACCEPTED",
      label: `Accepted by ${provider.businessName ?? provider.name}`,
      at: new Date().toISOString(),
    });
    return booking;
  });
}

export function rejectBooking(bookingId: string, providerId: string, note: string) {
  return mutateDb((db) => {
    const provider = requireProvider(db, providerId);
    const booking = db.bookings.find((b) => b.id === bookingId);
    if (!booking) throw new Error("Booking not found.");
    if (booking.providerId !== provider.id) throw new Error("You can only manage your own bookings.");
    if (booking.status !== "PENDING") throw new Error("Only pending requests can be declined.");
    if (!note.trim()) throw new Error("Add a short note so the customer knows why.");
    const nowIso = new Date().toISOString();
    booking.status = "REJECTED";
    booking.rejectionNote = note.trim();
    pushTimeline(booking, {
      status: "REJECTED",
      label: "Request declined by provider",
      at: nowIso,
      note: note.trim(),
    });
    const payment = db.payments.find((p) => p.bookingId === booking.id);
    if (payment && payment.status === "PENDING") {
      payment.status = "FAILED";
      payment.updatedAt = nowIso;
    }
    return booking;
  });
}

export function completeBooking(bookingId: string, providerId: string) {
  return mutateDb((db) => {
    const provider = requireProvider(db, providerId);
    const booking = db.bookings.find((b) => b.id === bookingId);
    if (!booking) throw new Error("Booking not found.");
    if (booking.providerId !== provider.id) throw new Error("You can only manage your own bookings.");
    if (booking.status !== "PAID") throw new Error("Unpaid bookings cannot be completed.");
    const nowIso = new Date().toISOString();
    booking.status = "COMPLETED";
    pushTimeline(booking, {
      status: "COMPLETED",
      label: "Service completed",
      at: nowIso,
      note: "Marked complete by the provider.",
    });
    return booking;
  });
}

export function payForBooking(
  bookingId: string,
  customerId: string,
  options?: { simulateFailure?: boolean; cardLast4?: string },
): { success: boolean; message: string; payment?: Payment } {
  return mutateDb((db) => {
    const customer = requireUser(db, customerId);
    const booking = db.bookings.find((b) => b.id === bookingId);
    if (!booking) throw new Error("Booking not found.");
    if (booking.customerId !== customer.id) throw new Error("You can only pay for your own bookings.");
    if (booking.status === "PAID" || booking.status === "COMPLETED") {
      throw new Error("This booking is already paid.");
    }
    if (booking.status !== "ACCEPTED") {
      throw new Error("Payment opens once the provider accepts your booking.");
    }
    let payment = db.payments.find((p) => p.bookingId === booking.id);
    if (!payment) {
      payment = {
        id: `p-${crypto.randomUUID().slice(0, 8)}`,
        ref: `PAY-${9100 + db.payments.length + 1}`,
        bookingId: booking.id,
        customerId: customer.id,
        providerId: booking.providerId,
        amount: booking.amount,
        status: "PENDING",
        method: "—",
        stripeRef: "",
        refundState: "NONE",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      db.payments.push(payment);
    }
    const nowIso = new Date().toISOString();
    if (options?.simulateFailure) {
      payment.status = "FAILED";
      payment.method = `Visa •••• ${options.cardLast4 ?? "0002"}`;
      payment.updatedAt = nowIso;
      return { success: false, message: "Your card was declined by the issuer. No money was taken.", payment };
    }
    payment.status = "PAID";
    payment.method = `Visa •••• ${options?.cardLast4 ?? "4242"}`;
    payment.stripeRef = `pi_3Q${crypto.randomUUID().slice(0, 10).replace(/-/g, "")}`;
    payment.paidAt = nowIso;
    payment.updatedAt = nowIso;
    booking.status = "PAID";
    pushTimeline(booking, {
      status: "PAID",
      label: "Payment confirmed by Stripe",
      at: nowIso,
      note: "Verified through the Stripe webhook before the booking was marked paid.",
    });
    return { success: true, message: "Payment confirmed.", payment };
  });
}

export function cancelBooking(bookingId: string, customerId: string) {
  return mutateDb((db) => {
    const customer = requireUser(db, customerId);
    const booking = db.bookings.find((b) => b.id === bookingId);
    if (!booking) throw new Error("Booking not found.");
    if (booking.customerId !== customer.id) throw new Error("You can only cancel your own bookings.");
    if (!["PENDING", "ACCEPTED", "PAID"].includes(booking.status)) {
      throw new Error("This booking can no longer be cancelled.");
    }
    const now = Date.now();
    const nowIso = new Date(now).toISOString();
    const payment = db.payments.find((p) => p.bookingId === booking.id);
    const wasPaid = booking.status === "PAID" && payment?.status === "PAID";
    const hoursToStart = (new Date(booking.scheduledAt).getTime() - now) / 3600000;
    const refundEligible = wasPaid && hoursToStart >= 24;

    let note = "No payment was captured.";
    if (wasPaid && refundEligible && payment) {
      payment.refundState = "REQUESTED";
      payment.refundRequestedAt = nowIso;
      payment.updatedAt = nowIso;
      note = "Full refund requested. Our team processes refunds within 5–7 working days.";
    } else if (wasPaid) {
      note = "Cancelled within 24 hours of the service — not eligible for a refund under the policy.";
    } else if (payment && payment.status === "PENDING") {
      payment.status = "FAILED";
      payment.updatedAt = nowIso;
    }

    booking.status = "CANCELLED";
    pushTimeline(booking, {
      status: "CANCELLED",
      label: "Booking cancelled by customer",
      at: nowIso,
      note,
    });
    return { booking, refundEligible, note };
  });
}

/* -------------------------------------------------------------------------- */
/*                                  SERVICES                                  */
/* -------------------------------------------------------------------------- */

function uniqueSlug(db: DbState, title: string, ignoreId?: string) {
  const base = slugify(title) || "service";
  let candidate = base;
  let i = 2;
  while (db.services.some((s) => s.slug === candidate && s.id !== ignoreId)) {
    candidate = `${base}-${i++}`;
  }
  return candidate;
}

function sanitizeServiceInput(input: ServiceInput): ServiceInput {
  const title = input.title.trim();
  if (title.length < 4) throw new Error("Title must be at least 4 characters.");
  if (input.description.trim().length < 20) throw new Error("Description must be at least 20 characters.");
  if (!input.categoryId) throw new Error("Choose a category.");
  if (!Number.isFinite(input.price) || input.price < 100) throw new Error("Price must be at least ৳100.");
  if (!Number.isFinite(input.duration) || input.duration < 30) throw new Error("Duration must be at least 30 minutes.");
  return {
    ...input,
    title,
    description: input.description.trim(),
    areas: input.areas.length ? input.areas : ["Dhaka"],
    highlights: input.highlights.filter((h) => h.trim()).map((h) => h.trim()),
    image: input.image.trim(),
  };
}

export function createService(providerId: string, input: ServiceInput) {
  return mutateDb((db) => {
    const provider = requireProvider(db, providerId);
    const clean = sanitizeServiceInput(input);
    if (!db.categories.some((c) => c.id === clean.categoryId)) throw new Error("Category not found.");
    const nowIso = new Date().toISOString();
    const service: Service = {
      id: `s-${crypto.randomUUID().slice(0, 8)}`,
      ...clean,
      slug: uniqueSlug(db, clean.title),
      providerId: provider.id,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.services.push(service);
    return service;
  });
}

export function updateService(serviceId: string, providerId: string, input: ServiceInput) {
  return mutateDb((db) => {
    const provider = requireProvider(db, providerId);
    const service = db.services.find((s) => s.id === serviceId);
    if (!service) throw new Error("Service not found.");
    if (service.providerId !== provider.id) throw new Error("You can only edit your own services.");
    const clean = sanitizeServiceInput(input);
    if (!db.categories.some((c) => c.id === clean.categoryId)) throw new Error("Category not found.");
    Object.assign(service, clean, {
      slug: uniqueSlug(db, clean.title, service.id),
      updatedAt: new Date().toISOString(),
    });
    return service;
  });
}

export function deleteService(serviceId: string, providerId: string) {
  return mutateDb((db) => {
    const provider = requireProvider(db, providerId);
    const service = db.services.find((s) => s.id === serviceId);
    if (!service) throw new Error("Service not found.");
    if (service.providerId !== provider.id) throw new Error("You can only delete your own services.");
    const blocking = db.bookings.find(
      (b) => b.serviceId === service.id && ["PENDING", "ACCEPTED", "PAID"].includes(b.status),
    );
    if (blocking) {
      throw new Error(`This service has an open booking (${blocking.ref}). Resolve it before deleting the service.`);
    }
    db.services = db.services.filter((s) => s.id !== service.id);
    return true;
  });
}

/* -------------------------------------------------------------------------- */
/*                                    ADMIN                                   */
/* -------------------------------------------------------------------------- */

export function adminUpdateUserRole(actorId: string, userId: string, role: Role) {
  return mutateDb((db) => {
    const actor = requireAdmin(db, actorId);
    if (actor.id === userId) throw new Error("You cannot change your own role.");
    const target = userById(db, userId);
    if (!target) throw new Error("User not found.");
    target.role = role;
    return getPublicUser(target);
  });
}

export function adminSetUserBlocked(actorId: string, userId: string, blocked: boolean) {
  return mutateDb((db) => {
    const actor = requireAdmin(db, actorId);
    if (actor.id === userId) throw new Error("You cannot block your own account.");
    const target = userById(db, userId);
    if (!target) throw new Error("User not found.");
    target.isBlocked = blocked;
    if (blocked) {
      // Local mock of revoking every session: password and 2FA stay, session cookie is invalidated by the client.
      db.otps[`REVOKED:${userId}`] = {
        code: "1",
        purpose: "EMAIL",
        expiresAt: new Date().toISOString(),
      };
    }
    return getPublicUser(target);
  });
}

export function adminSetServiceStatus(actorId: string, serviceId: string, status: ServiceStatus) {
  return mutateDb((db) => {
    requireAdmin(db, actorId);
    const service = db.services.find((s) => s.id === serviceId);
    if (!service) throw new Error("Service not found.");
    service.status = status;
    service.updatedAt = new Date().toISOString();
    return service;
  });
}

export function adminMarkRefundDone(actorId: string, paymentId: string) {
  return mutateDb((db) => {
    requireAdmin(db, actorId);
    const payment = db.payments.find((p) => p.id === paymentId);
    if (!payment) throw new Error("Payment not found.");
    if (payment.refundState !== "REQUESTED") throw new Error("This payment has no pending refund request.");
    const nowIso = new Date().toISOString();
    payment.refundState = "REFUNDED";
    payment.status = "REFUNDED";
    payment.refundedAt = nowIso;
    payment.updatedAt = nowIso;
    const booking = db.bookings.find((b) => b.id === payment.bookingId);
    if (booking) {
      pushTimeline(booking, {
        status: "CANCELLED",
        label: "Refund processed",
        at: nowIso,
        note: `Manual refund of ৳${payment.amount.toLocaleString("en-US")} completed by AvailCore.`,
      });
    }
    return payment;
  });
}
