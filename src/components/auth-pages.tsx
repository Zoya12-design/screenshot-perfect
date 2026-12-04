import { Link, useNavigate } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  PackageSearch,
  UserRound,
} from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth-context";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import {
  getPostSignInPath,
  mapSignInError,
  mapSignUpError,
  sanitizeRedirectPath,
  signInSchema,
  signUpSchema,
} from "@/lib/auth-helpers";
import { cn } from "@/lib/utils";

const authInputClass =
  "w-full rounded-md border border-input bg-background px-3 py-2.5 text-sm text-foreground outline-none transition focus:ring-2 focus:ring-ring";

function AuthShell({
  eyebrow,
  title,
  description,
  children,
  footer,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b border-border/80 bg-card/95 backdrop-blur-md">
        <div className="mx-auto flex h-[72px] w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
              <PackageSearch size={21} />
            </span>
            <span className="font-display text-lg font-extrabold text-foreground">CampusFind</span>
          </div>
          <span className="hidden text-xs font-medium text-muted-foreground sm:inline">
            Campus lost &amp; found portal
          </span>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-md">
          <div className="rounded-lg border border-border bg-card p-6 shadow-soft sm:p-8">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-primary">{eyebrow}</p>
            <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              {title}
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
            <div className="mt-6">{children}</div>
          </div>
          <div className="mt-5 text-center text-sm text-muted-foreground">{footer}</div>
        </div>
      </main>
    </div>
  );
}

function AuthField({
  label,
  htmlFor,
  required = true,
  error,
  hint,
  children,
}: {
  label: string;
  htmlFor?: string | undefined;
  required?: boolean | undefined;
  error?: string | undefined;
  hint?: string | undefined;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-foreground">
        {label}
        {required && (
          <span className="ml-1 text-destructive" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p className="text-xs font-medium text-destructive" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

export function SignInPage({ redirectTo }: { redirectTo?: string | undefined }) {
  const { session, roles, loading } = useAuth();
  const navigate = useNavigate();
  const safeRedirect = sanitizeRedirectPath(redirectTo);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.title = "Sign In | CampusFind";
    }
  }, []);

  useEffect(() => {
    if (!loading && session) {
      const destination = getPostSignInPath(roles, safeRedirect);
      void navigate({ href: destination, replace: true });
    }
  }, [loading, session, roles, safeRedirect, navigate]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setFieldErrors({});

    const parsed = signInSchema.safeParse({ email, password });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const key = issue.path[0];
        if (typeof key === "string") nextErrors[key] = issue.message;
      });
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      });

      if (error) {
        setFormError(mapSignInError(error));
        return;
      }

      toast.success("Signed in", {
        description: safeRedirect
          ? "Welcome back — returning to your requested page."
          : "Welcome back — opening your dashboard.",
      });
    } catch {
      setFormError("Unable to reach the authentication service. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      eyebrow="Campus account"
      title="Sign in to CampusFind"
      description="Use your email and password to access your dashboard."
      footer={
        <>
          New to CampusFind?{" "}
          <Link
            to="/sign-up"
            search={safeRedirect ? { redirect: safeRedirect } : {}}
            className="font-semibold text-primary hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <AuthField label="Email" htmlFor="signin-email" error={fieldErrors["email"]}>
          <div className="relative">
            <Mail
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <input
              id="signin-email"
              type="email"
              autoComplete="email"
              aria-invalid={Boolean(fieldErrors["email"])}
              className={cn(
                authInputClass,
                "pl-9",
                fieldErrors["email"] && "border-destructive focus:ring-destructive/40",
              )}
              value={email}
              onChange={(event) => {
                setEmail(event.target.value.slice(0, 254));
                setFieldErrors((prev) => ({ ...prev, email: "" }));
                setFormError("");
              }}
              placeholder="name@example.com"
              maxLength={254}
              disabled={submitting}
            />
          </div>
        </AuthField>

        <AuthField label="Password" htmlFor="signin-password" error={fieldErrors["password"]}>
          <div className="relative">
            <Lock
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <input
              id="signin-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              aria-invalid={Boolean(fieldErrors["password"])}
              className={cn(
                authInputClass,
                "pl-9 pr-10",
                fieldErrors["password"] && "border-destructive focus:ring-destructive/40",
              )}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value.slice(0, 128));
                setFieldErrors((prev) => ({ ...prev, password: "" }));
                setFormError("");
              }}
              placeholder="Enter your password"
              maxLength={128}
              disabled={submitting}
            />
            <button
              type="button"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((prev) => !prev)}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </AuthField>

        <Button type="submit" size="lg" className="mt-2 w-full" disabled={submitting || loading}>
          {submitting ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Signing in...
            </>
          ) : (
            <>
              Sign in
              <ArrowRight size={16} />
            </>
          )}
        </Button>
      </form>
    </AuthShell>
  );
}

export function SignUpPage({ redirectTo }: { redirectTo?: string | undefined }) {
  const { session, roles, loading, refreshUserData } = useAuth();
  const navigate = useNavigate();
  const safeRedirect = sanitizeRedirectPath(redirectTo);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [pendingConfirmationEmail, setPendingConfirmationEmail] = useState("");

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.title = pendingConfirmationEmail
        ? "Verify Email | CampusFind"
        : "Create Account | CampusFind";
    }
  }, [pendingConfirmationEmail]);

  useEffect(() => {
    if (!loading && session) {
      const destination = getPostSignInPath(roles, safeRedirect);
      void navigate({ href: destination, replace: true });
    }
  }, [loading, session, roles, safeRedirect, navigate]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setFieldErrors({});

    const parsed = signUpSchema.safeParse({
      fullName,
      email,
      password,
      confirmPassword,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const key = issue.path[0];
        if (typeof key === "string" && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      });
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const redirectTo = typeof window !== "undefined" ? window.location.origin : undefined;
      const { data, error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          data: {
            full_name: parsed.data.fullName,
          },
          ...(redirectTo ? { emailRedirectTo: redirectTo } : {}),
        },
      });

      if (error) {
        const mapped = mapSignUpError(error);
        if (mapped.field) {
          setFieldErrors({ [mapped.field]: mapped.message });
        }
        setFormError(mapped.message);
        return;
      }

      // Supabase returns an empty identities array when email confirmation is enabled
      // and the email is already registered.
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        const msg = "An account with this email is already registered. Try signing in instead.";
        setFieldErrors({ email: msg });
        setFormError(msg);
        return;
      }

      if (data.session && data.user) {
        // Ensure profiles row has the user's full name if no trigger already populated it.
        const { data: existingProfile } = await supabase
          .from("profiles")
          .select("id")
          .eq("id", data.user.id)
          .maybeSingle();

        if (!existingProfile) {
          await supabase.from("profiles").upsert(
            {
              id: data.user.id,
              full_name: parsed.data.fullName,
              email: parsed.data.email,
            },
            { onConflict: "id" },
          );
        }

        await refreshUserData();
        toast.success("Account created", {
          description: "Welcome to CampusFind — opening your dashboard.",
        });
        return;
      }

      setPendingConfirmationEmail(parsed.data.email);
      toast.success("Account created", {
        description: "Check your email inbox to confirm your account before signing in.",
      });
    } catch {
      setFormError("Unable to create your account right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (pendingConfirmationEmail) {
    return (
      <AuthShell
        eyebrow="Verify your email"
        title="Check your inbox"
        description="One quick step before you sign in."
        footer={
          <>
            Already confirmed?{" "}
            <Link
              to="/sign-in"
              search={safeRedirect ? { redirect: safeRedirect } : {}}
              className="font-semibold text-primary hover:underline"
            >
              Sign in
            </Link>
          </>
        }
      >
        <div className="space-y-4 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-campus-found-soft text-campus-found">
            <CheckCircle2 size={28} />
          </span>
          <p className="text-sm leading-6 text-muted-foreground">
            We sent a confirmation link to{" "}
            <strong className="text-foreground">{pendingConfirmationEmail}</strong>. Confirm your
            email address, then sign in to reach your dashboard.
          </p>
          <Button asChild size="lg" className="w-full">
            <Link to="/sign-in" search={safeRedirect ? { redirect: safeRedirect } : {}}>
              Go to sign in
              <ArrowRight size={16} />
            </Link>
          </Button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      eyebrow="Join CampusFind"
      title="Create your account"
      description="Sign up with your email to report or claim lost items."
      footer={
        <>
          Already have an account?{" "}
          <Link
            to="/sign-in"
            search={safeRedirect ? { redirect: safeRedirect } : {}}
            className="font-semibold text-primary hover:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <AuthField label="Full name" htmlFor="signup-name" error={fieldErrors["fullName"]}>
          <div className="relative">
            <UserRound
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <input
              id="signup-name"
              type="text"
              autoComplete="name"
              aria-invalid={Boolean(fieldErrors["fullName"])}
              className={cn(
                authInputClass,
                "pl-9",
                fieldErrors["fullName"] && "border-destructive focus:ring-destructive/40",
              )}
              value={fullName}
              onChange={(event) => {
                setFullName(event.target.value.slice(0, 80));
                setFieldErrors((prev) => ({ ...prev, fullName: "" }));
                setFormError("");
              }}
              placeholder="e.g. Amara Khan"
              maxLength={80}
              disabled={submitting}
            />
          </div>
        </AuthField>

        <AuthField label="Email" htmlFor="signup-email" error={fieldErrors["email"]}>
          <div className="relative">
            <Mail
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <input
              id="signup-email"
              type="email"
              autoComplete="email"
              aria-invalid={Boolean(fieldErrors["email"])}
              className={cn(
                authInputClass,
                "pl-9",
                fieldErrors["email"] && "border-destructive focus:ring-destructive/40",
              )}
              value={email}
              onChange={(event) => {
                setEmail(event.target.value.slice(0, 254));
                setFieldErrors((prev) => ({ ...prev, email: "" }));
                setFormError("");
              }}
              placeholder="name@example.com"
              maxLength={254}
              disabled={submitting}
            />
          </div>
        </AuthField>

        <AuthField
          label="Password"
          htmlFor="signup-password"
          error={fieldErrors["password"]}
          hint="At least 8 characters with a letter and a number."
        >
          <div className="relative">
            <Lock
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <input
              id="signup-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              aria-invalid={Boolean(fieldErrors["password"])}
              className={cn(
                authInputClass,
                "pl-9 pr-10",
                fieldErrors["password"] && "border-destructive focus:ring-destructive/40",
              )}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value.slice(0, 128));
                setFieldErrors((prev) => ({ ...prev, password: "" }));
                setFormError("");
              }}
              placeholder="Create a strong password"
              maxLength={128}
              disabled={submitting}
            />
            <button
              type="button"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((prev) => !prev)}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </AuthField>

        <AuthField
          label="Confirm password"
          htmlFor="signup-confirm-password"
          error={fieldErrors["confirmPassword"]}
        >
          <div className="relative">
            <Lock
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <input
              id="signup-confirm-password"
              type={showConfirmPassword ? "text" : "password"}
              autoComplete="new-password"
              aria-invalid={Boolean(fieldErrors["confirmPassword"])}
              className={cn(
                authInputClass,
                "pl-9 pr-10",
                fieldErrors["confirmPassword"] && "border-destructive focus:ring-destructive/40",
              )}
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value.slice(0, 128));
                setFieldErrors((prev) => ({ ...prev, confirmPassword: "" }));
                setFormError("");
              }}
              placeholder="Re-enter your password"
              maxLength={128}
              disabled={submitting}
            />
            <button
              type="button"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
              aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
              onClick={() => setShowConfirmPassword((prev) => !prev)}
            >
              {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </AuthField>

        <Button type="submit" size="lg" className="mt-2 w-full" disabled={submitting || loading}>
          {submitting ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Creating account...
            </>
          ) : (
            <>
              Create account
              <ArrowRight size={16} />
            </>
          )}
        </Button>
      </form>
    </AuthShell>
  );
}
