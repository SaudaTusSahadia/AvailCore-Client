import type { Booking, Payment, Role, User } from "@/types";
import type { ChatHistoryMessage, ChatMessageResult, ChatStatus } from "@/lib/chat";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api/v1"
).replace(/\/+$/, "");

const ACCESS_TOKEN_KEY = "availcore.access_token.v1";

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(ACCESS_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAccessToken(token: string | undefined) {
  if (typeof window === "undefined" || !token) return;
  try {
    window.localStorage.setItem(ACCESS_TOKEN_KEY, token);
  } catch {
    // Ignore storage errors; cookie auth remains active when allowed.
  }
}

export function clearAccessToken() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  } catch {
    // Ignore.
  }
}

export class ApiError extends Error {
  status: number;
  errorSources: Array<{ path?: string; message: string }>;
  constructor(message: string, status: number, errorSources?: Array<{ path?: string; message: string }>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errorSources = errorSources ?? [];
  }
}

/** Thrown when the API server cannot be reached at all (offline / not running). */
export class ApiNetworkError extends Error {
  constructor(message = "Could not reach the AvailCore server. Check that the backend is running.") {
    super(message);
    this.name = "ApiNetworkError";
  }
}

export function isApiNetworkError(error: unknown): error is ApiNetworkError {
  return error instanceof ApiNetworkError;
}

type ApiEnvelope<T> = {
  success: boolean;
  message: string;
  data: T;
  meta?: Record<string, unknown>;
  errorSources?: Array<{ path?: string; message: string }>;
};

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  formData?: FormData;
  signal?: AbortSignal;
  /** When true, an HTTP 200 response with success:false still resolves with its data. */
  allowUnsuccessful?: boolean;
};

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  const headers: Record<string, string> = { Accept: "application/json" };
  const token = getAccessToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  let body: BodyInit | undefined;

  if (options.formData) {
    body = options.formData;
  } else if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(options.body);
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? "GET",
      headers,
      body,
      credentials: "include",
      cache: "no-store",
      signal: options.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiNetworkError();
  }

  let payload: Partial<ApiEnvelope<T>> | null = null;
  try {
    payload = (await response.json()) as Partial<ApiEnvelope<T>>;
  } catch {
    payload = null;
  }

  if (!response.ok || (payload?.success === false && !(options.allowUnsuccessful && response.status === 200))) {
    const message =
      payload?.message ||
      (response.status === 0 ? "Could not reach the AvailCore server." : `Request failed (${response.status}).`);
    throw new ApiError(message, response.status, payload?.errorSources);
  }

  return payload?.data as T;
}

/* -------------------------------------------------------------------------- */
/*                                  AUTH API                                  */
/* -------------------------------------------------------------------------- */

export type ApiLoginResult =
  | { status: "ok"; user: User; accessToken?: string }
  | { status: "two-factor"; user: User; pendingToken: string; expiresAt: string }
  | { status: "unverified"; user: User; code: string; delivered?: boolean; accessToken?: string };

export type ApiOtpResult = { code: string; delivered: boolean };
export type ApiForgotResult = { code?: string; delivered: boolean };

export const authApi = {
  register(input: { name: string; email: string; password: string }) {
    return apiRequest<{ user: User; code: string; delivered: boolean }>("/auth/register", {
      method: "POST",
      body: input,
    });
  },
  async verifyEmail(email: string, code: string) {
    const res = await apiRequest<{ user: User; accessToken?: string }>("/auth/verify-email", {
      method: "POST",
      body: { email, code },
    });
    setAccessToken(res.accessToken);
    return res;
  },
  resendOtp(email: string) {
    return apiRequest<ApiOtpResult>("/auth/resend-otp", {
      method: "POST",
      body: { email },
    });
  },
  async login(email: string, password: string) {
    const res = await apiRequest<ApiLoginResult>("/auth/login", {
      method: "POST",
      body: { email, password },
    });
    if ("accessToken" in res) setAccessToken(res.accessToken);
    return res;
  },
  async demoLogin(role: Role) {
    const res = await apiRequest<{ status: "ok"; user: User; accessToken?: string }>("/auth/demo-login", {
      method: "POST",
      body: { role },
    });
    setAccessToken(res.accessToken);
    return res;
  },
  async verifyTotp(code: string, pendingToken: string) {
    const res = await apiRequest<{ status: "ok"; user: User; accessToken?: string }>("/auth/verify-totp", {
      method: "POST",
      body: { code, pendingToken },
    });
    setAccessToken(res.accessToken);
    return res;
  },
  forgotPassword(email: string) {
    return apiRequest<ApiForgotResult>("/auth/forgot-password", {
      method: "POST",
      body: { email },
    });
  },
  verifyResetOtp(email: string, otp: string) {
    return apiRequest<{ valid: boolean }>("/auth/verify-reset-otp", {
      method: "POST",
      body: { email, otp },
    });
  },
  resetPassword(email: string, otp: string, newPassword: string) {
    return apiRequest<{ success: boolean }>("/auth/reset-password", {
      method: "POST",
      body: { email, otp, newPassword },
    });
  },
  logout() {
    clearAccessToken();
    return apiRequest<{ success: boolean }>("/auth/logout", { method: "POST", body: {} });
  },
  me() {
    return apiRequest<{ user: User }>("/auth/me");
  },
};

/* -------------------------------------------------------------------------- */
/*                               ASSISTANT API                                */
/* -------------------------------------------------------------------------- */

export const chatApi = {
  status() {
    return apiRequest<ChatStatus>("/chat/status");
  },
  message(message: string, history: ChatHistoryMessage[]) {
    return apiRequest<ChatMessageResult>("/chat/message", {
      method: "POST",
      body: { message, history },
    });
  },
};

/* -------------------------------------------------------------------------- */
/*                                UPLOAD API                                  */
/* -------------------------------------------------------------------------- */

export type UploadImageResult = {
  url: string;
  displayUrl: string;
  deleteUrl: string;
  thumbUrl: string;
  width: number | null;
  height: number | null;
  size: number | null;
  provider: "imgbb";
};

export const uploadsApi = {
  uploadImage(file: File) {
    const form = new FormData();
    form.append("image", file);
    return apiRequest<UploadImageResult>("/uploads/image", { method: "POST", formData: form });
  },
};

/* -------------------------------------------------------------------------- */
/*                               PAYMENTS API                                 */
/* -------------------------------------------------------------------------- */

export type StripeIntentResponse = {
  mode: "stripe";
  payment: Payment;
  booking: Booking;
  clientSecret: string;
  paymentIntentId: string;
  publishableKey: string;
  amount: number;
  currency: string;
};

export type StripeConfirmResponse = {
  verified: boolean;
  outcome: "SUCCEEDED" | "FAILED" | "PENDING";
  payment: Payment;
  booking: Booking;
};

export const paymentsApi = {
  createIntent(bookingId: string) {
    return apiRequest<StripeIntentResponse>("/payments/create-intent", {
      method: "POST",
      body: { bookingId },
    });
  },
  confirmIntent(paymentIntentId: string, bookingId?: string) {
    return apiRequest<StripeConfirmResponse>("/payments/confirm-intent", {
      method: "POST",
      body: { paymentIntentId, ...(bookingId ? { bookingId } : {}) },
      allowUnsuccessful: true,
    });
  },
};

/* -------------------------------------------------------------------------- */
/*                                 USERS API                                  */
/* -------------------------------------------------------------------------- */

export type TotpSetupResponse = {
  secret: string;
  otpauthUrl: string;
  issuer: string;
  account: string;
};

export const usersApi = {
  changePassword(currentPassword: string, newPassword: string) {
    return apiRequest<{ success: boolean }>("/users/me/password", {
      method: "PATCH",
      body: { currentPassword, newPassword },
    });
  },
  beginTotpSetup() {
    return apiRequest<TotpSetupResponse>("/users/me/2fa/setup", {
      method: "POST",
      body: {},
    });
  },
  confirmTotpSetup(code: string) {
    return apiRequest<{ user: User }>("/users/me/2fa/confirm", {
      method: "POST",
      body: { code },
    });
  },
  disableTotp(code: string) {
    return apiRequest<{ user: User }>("/users/me/2fa/disable", {
      method: "POST",
      body: { code },
    });
  },
};
