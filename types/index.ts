export type Role = "CUSTOMER" | "PROVIDER" | "ADMIN";

export type ServiceStatus = "ACTIVE" | "INACTIVE";

export type BookingStatus =
  | "PENDING"
  | "ACCEPTED"
  | "PAID"
  | "COMPLETED"
  | "REJECTED"
  | "CANCELLED";

export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED";

export type RefundState = "NONE" | "REQUESTED" | "REFUNDED";

export type OtpPurpose = "EMAIL" | "RESET";

export interface User {
  id: string;
  name: string;
  email: string;
  /** Local demo only. A real deployment stores hashes in Better Auth's Account table. */
  password?: string;
  role: Role;
  phone: string;
  address: string;
  image: string;
  isBlocked: boolean;
  twoFactorEnabled: boolean;
  totpSecret?: string;
  emailVerified: boolean;
  createdAt: string;
  /** Provider profile details */
  businessName?: string;
  bio?: string;
  rating?: number;
  jobsDone?: number;
  since?: number;
  /** Demo admin accounts are read-only, enforced in the data layer. */
  readOnly?: boolean;
  isDemo?: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  tagline: string;
}

export interface Service {
  id: string;
  title: string;
  slug: string;
  description: string;
  price: number;
  duration: number;
  image: string;
  categoryId: string;
  providerId: string;
  areas: string[];
  status: ServiceStatus;
  highlights: string[];
  createdAt: string;
  updatedAt: string;
}

export interface TimelineEvent {
  status: BookingStatus | "CREATED";
  label: string;
  at: string;
  note?: string;
}

export interface Booking {
  id: string;
  ref: string;
  customerId: string;
  providerId: string;
  serviceId: string;
  categoryId: string;
  serviceTitle: string;
  serviceImage: string;
  providerName: string;
  customerName: string;
  customerPhone: string;
  scheduledAt: string;
  duration: number;
  address: string;
  notes: string;
  amount: number;
  status: BookingStatus;
  rejectionNote?: string;
  createdAt: string;
  updatedAt: string;
  timeline: TimelineEvent[];
}

export interface Payment {
  id: string;
  ref: string;
  bookingId: string;
  customerId: string;
  providerId: string;
  amount: number;
  status: PaymentStatus;
  method: string;
  stripeRef: string;
  paidAt?: string;
  refundState: RefundState;
  refundRequestedAt?: string;
  refundedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OtpRecord {
  code: string;
  purpose: OtpPurpose;
  expiresAt: string;
}

export interface DbState {
  version: number;
  seededAt: string;
  users: User[];
  categories: Category[];
  services: Service[];
  bookings: Booking[];
  payments: Payment[];
  otps: Record<string, OtpRecord>;
  totpPending: Record<string, string>;
}

export type ServiceInput = {
  title: string;
  categoryId: string;
  description: string;
  price: number;
  duration: number;
  areas: string[];
  image: string;
  status: ServiceStatus;
  highlights: string[];
};
