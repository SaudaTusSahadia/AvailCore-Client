
import { authClient } from "@/lib/auth-client";

// Email and password login
export async function loginUser(
  email: string,
  password: string
) {
  const { data, error } = await authClient.signIn.email({
    email,
    password,
  });

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

// Google login
export async function loginWithGoogle() {
  const { error } = await authClient.signIn.social({
    provider: "google",
    callbackURL: "/dashboard",
  });

  if (error) {
    throw new Error(error.message);
  }
}

// Logout
export async function logoutUser() {
  const { error } = await authClient.signOut();

  if (error) {
    throw new Error(error.message);
  }
}
