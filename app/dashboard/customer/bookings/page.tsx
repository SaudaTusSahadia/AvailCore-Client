import type { Metadata } from "next";
import { CustomerBookings } from "@/components/dashboard/customer/CustomerBookings";

export const metadata: Metadata = {
  title: "My bookings",
};

export default function CustomerBookingsPage() {
  return <CustomerBookings />;
}
