import type { Metadata } from "next";
import { ProviderBookings } from "@/components/dashboard/provider/ProviderBookings";

export const metadata: Metadata = {
  title: "Bookings",
};

export default function ProviderBookingsPage() {
  return <ProviderBookings />;
}
