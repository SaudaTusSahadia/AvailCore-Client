import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Forgot password",
  description: "Request a 6-digit reset code for your AvailCore account.",
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
