

import GoogleLoginButton from "@/components/auth/GoogleLoginButton";
import LoginForm from "@/components/auth/LoginForm";
import Link from "next/link";

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">

        <div className="text-center">
          <h1 className="text-3xl font-bold">Welcome Back</h1>
          <p className="text-gray-500">
            Login to your AvailCore account
          </p>
        </div>

        <LoginForm />

        <div className="text-center text-gray-500">
          OR
        </div>

        <GoogleLoginButton />

        <p className="text-center">
          Don&apos;t have an account?{" "}
          <Link href="/register" className="text-blue-600">
            Register
          </Link>
        </p>

      </div>
    </div>
  );
}
