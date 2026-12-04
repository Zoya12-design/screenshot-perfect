import { z } from "zod";

import type { Database } from "@/integrations/supabase/types";

export type AppRole = Database["public"]["Enums"]["app_role"];
export type UserProfile = Database["public"]["Tables"]["profiles"]["Row"];
export type DashboardPath = "/student-dashboard" | "/verifier-dashboard" | "/admin-dashboard";

export const signUpSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Enter your full name.")
      .max(80, "Keep your name under 80 characters."),
    email: z
      .string()
      .trim()
      .email("Enter a valid email address.")
      .max(254, "Keep your email under 254 characters."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(128, "Keep your password under 128 characters.")
      .refine((value) => /[A-Za-z]/.test(value) && /\d/.test(value), {
        message: "Password is too weak. Include at least one letter and one number.",
      }),
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .superRefine((values, context) => {
    if (values.password !== values.confirmPassword) {
      context.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "Passwords do not match.",
      });
    }
  });

export const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .max(254, "Keep your email under 254 characters."),
  password: z.string().min(1, "Enter your password.").max(128, "Password is too long."),
});

export function resolvePrimaryRole(roles: AppRole[]): AppRole | null {
  if (roles.includes("admin")) return "admin";
  if (roles.includes("verifier")) return "verifier";
  if (roles.includes("student")) return "student";
  return null;
}

export function getDashboardPath(roles: AppRole[]): DashboardPath {
  const primary = resolvePrimaryRole(roles);
  if (primary === "admin") return "/admin-dashboard";
  if (primary === "verifier") return "/verifier-dashboard";
  return "/student-dashboard";
}

export function sanitizeRedirectPath(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return undefined;
  }
  if (
    [...trimmed].some((ch) => {
      const code = ch.charCodeAt(0);
      return code < 32 || code === 127;
    })
  ) {
    return undefined;
  }

  try {
    const parsed = new URL(trimmed, "https://campusfind.local");
    if (parsed.origin !== "https://campusfind.local") return undefined;
    if (parsed.pathname === "/sign-in" || parsed.pathname === "/sign-up") {
      return undefined;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return undefined;
  }
}

export function validateAuthRedirectSearch(search: Record<string, unknown>): {
  redirect?: string | undefined;
} {
  const redirect = sanitizeRedirectPath(search["redirect"]);
  return redirect ? { redirect } : {};
}

export function getPostSignInPath(roles: AppRole[], redirect?: string | null): string {
  const safeRedirect = sanitizeRedirectPath(redirect);
  if (safeRedirect) {
    if (safeRedirect === "/" && !roles.includes("student")) {
      return getDashboardPath(roles);
    }
    return safeRedirect;
  }
  return getDashboardPath(roles);
}

export function formatRoleLabel(role: AppRole): string {
  if (role === "admin") return "Admin";
  if (role === "verifier") return "Verifier";
  return "Student";
}

export function mapSignUpError(
  error: { message?: string | undefined; code?: string | undefined } | null,
): {
  field?: "email" | "password";
  message: string;
} {
  const code = (error?.code ?? "").toLowerCase();
  const msg = (error?.message ?? "").toLowerCase();

  if (
    code === "user_already_exists" ||
    code === "email_exists" ||
    msg.includes("already registered") ||
    msg.includes("already exists") ||
    msg.includes("already been registered")
  ) {
    return {
      field: "email",
      message: "An account with this email is already registered. Try signing in instead.",
    };
  }

  if (
    code === "weak_password" ||
    msg.includes("weak") ||
    (msg.includes("password") &&
      (msg.includes("short") || msg.includes("least") || msg.includes("characters")))
  ) {
    return {
      field: "password",
      message: "This password is too weak. Use at least 8 characters with letters and numbers.",
    };
  }

  if (code === "invalid_email" || msg.includes("invalid email")) {
    return {
      field: "email",
      message: "Enter a valid email address.",
    };
  }

  if (code === "over_email_send_rate_limit" || msg.includes("rate limit")) {
    return {
      message: "Too many sign-up attempts right now. Please wait a moment and try again.",
    };
  }

  if (msg.includes("failed to fetch") || msg.includes("network") || msg.includes("load failed")) {
    return {
      message: "Could not reach the sign-up service. Check your connection and try again.",
    };
  }

  return {
    message: "Could not create your account right now. Please check your details and try again.",
  };
}

export function mapSignInError(
  error: { message?: string | undefined; code?: string | undefined } | null,
): string {
  const code = (error?.code ?? "").toLowerCase();
  const msg = (error?.message ?? "").toLowerCase();

  if (
    code === "invalid_login_credentials" ||
    code === "invalid_credentials" ||
    msg.includes("invalid login credentials") ||
    msg.includes("invalid credentials")
  ) {
    return "Incorrect email or password. Please check your credentials and try again.";
  }

  if (code === "email_not_confirmed" || msg.includes("email not confirmed")) {
    return "Please confirm your email address before signing in. Check your inbox for the verification link.";
  }

  if (
    code === "over_request_rate_limit" ||
    msg.includes("rate limit") ||
    msg.includes("too many")
  ) {
    return "Too many sign-in attempts. Please wait a moment and try again.";
  }

  if (msg.includes("failed to fetch") || msg.includes("network") || msg.includes("load failed")) {
    return "Could not reach the sign-in service. Check your connection and try again.";
  }

  return "Unable to sign in right now. Please check your email and password and try again.";
}
