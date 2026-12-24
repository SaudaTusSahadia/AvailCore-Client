
"use client";

import { useState } from "react";
import { loginWithGoogle } from "@/lib/auth";

export default function GoogleLoginButton() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleGoogleLogin = async () => {
    try {
      setLoading(true);
      setError("");

      await loginWithGoogle();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Google login failed"
      );
      setLoading(false);
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={handleGoogleLogin}
        disabled={loading}
        className="w-full border p-3 rounded-lg"
      >
        {loading ? "Redirecting..." : "Continue with Google"}
      </button>

      {error && (
        <p className="text-red-500 text-sm mt-2">{error}</p>
      )}
    </div>
  );
}
