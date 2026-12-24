import type { Metadata } from "next";
import { VerifyResetOtpForm } from "@/components/auth/VerifyResetOtpForm";

export const metadata: Metadata = {
  title: "Verify reset code",
  description: "Enter the 6-digit code sent to your inbox to reset your AvailCore password.",
};

export default function VerifyResetOtpPage() {
  return <VerifyResetOtpForm />;
}
