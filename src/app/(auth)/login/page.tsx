"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";

import { authClient } from "@/app/lib/auth-client";
import { toast } from "react-toastify";
import {
  cardClass,
  errorListClass,
  inputClass,
  inputErrorClass,
  labelClass,
  primaryButtonClass,
  secondaryButtonClass,
  secondaryLinkClass,
} from "@/components/formStyles";

import type { LoginFieldErrors, LoginFieldKey, LoginForm } from "@/types";

const initialState: LoginForm = {
  email: "",
  password: "",
};

/** Only allow same-origin paths so the redirect can't leave the site. */
const resolveCallbackUrl = (value: string | null): string | null => {
  if (!value) return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  return value;
};

function validate(form: LoginForm): LoginFieldErrors {
  const errors: LoginFieldErrors = {};

  const email = form.email.trim();
  if (!email) {
    errors.email = ["Email is required"];
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = ["Enter a valid email address"];
  }

  if (!form.password) {
    errors.password = ["Password is required"];
  }

  return errors;
}

function LoginCard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [form, setForm] = useState<LoginForm>(initialState);
  const [errors, setErrors] = useState<LoginFieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const setField = (field: LoginFieldKey, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFormError(null);
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const { data, error } = await authClient.signIn.email({
        email: form.email.trim(),
        password: form.password,
      });

      if (error) {
        setFormError(error.message || "Invalid email or password.");
        return;
      }

      if (data?.user?.isBlocked === true) {
        toast.warning("Your account has been blocked by the admin.");
      } else {
        toast.success("Sign in successful! Welcome back.");
      }
      console.log("[KrishiHaat] Sign-in successful:", form.email.trim());
      const role = (data?.user?.role ?? "user").trim().toLowerCase();
      const roleDashboard =
        role === "admin"
          ? "/dashboard/admin"
          : role === "operator"
            ? "/dashboard/operator"
            : "/dashboard/user";
      router.push(
        resolveCallbackUrl(searchParams.get("callbackUrl")) ?? roleDashboard
      );
      router.refresh();
    } catch (err) {
      console.error("[KrishiHaat] Sign-in request failed:", err);
      setFormError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async() => {
    await authClient.signIn.social({
      provider: "google",
      // After Google sign-in the proxy resolves /dashboard to the caller's
      // role dashboard when no explicit callbackUrl was provided.
      callbackURL:
        resolveCallbackUrl(searchParams.get("callbackUrl")) ?? "/dashboard",
    });
  };

  const fieldError = (field: LoginFieldKey) =>
    errors[field] ? (
      <ul id={`${field}-error`} className={errorListClass}>
        {errors[field]!.map((message) => (
          <li key={message}>{message}</li>
        ))}
      </ul>
    ) : null;

  const inputProps = (field: LoginFieldKey) => ({
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? `${field}-error` : undefined,
  });

  return (
    <main className="flex flex-1 items-center justify-center bg-zinc-50 px-4 py-10 sm:py-14">
      <div className={cardClass}>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
          Welcome back
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Sign in to continue to KrishiHaat.
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">

          <div className="space-y-1.5">
            <label htmlFor="email" className={labelClass}>
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={(event) => setField("email", event.target.value)}
              className={`${inputClass}${errors.email ? ` ${inputErrorClass}` : ""}`}
              {...inputProps("email")}
            />
            {fieldError("email")}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="password" className={labelClass}>
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="Your password"
              value={form.password}
              onChange={(event) => setField("password", event.target.value)}
              className={`${inputClass}${errors.password ? ` ${inputErrorClass}` : ""}`}
              {...inputProps("password")}
            />
            {fieldError("password")}
          </div>

          {formError && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className={`${primaryButtonClass} mt-2`}
          >
            {submitting ? "Logging in…" : "Log in"}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <span className="h-px flex-1 bg-zinc-200" aria-hidden="true" />
          <span className="text-xs font-medium uppercase tracking-wide text-zinc-400">
            or
          </span>
          <span className="h-px flex-1 bg-zinc-200" aria-hidden="true" />
        </div>

        <button type="button" onClick={handleGoogleLogin} className={secondaryButtonClass}>
          <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.84z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          Continue with Google
        </button>

        <p className="mt-6 text-center text-sm text-zinc-600">
          New to KrishiHaat?{" "}
          <Link href="/register" className={secondaryLinkClass}>
            Create an account
          </Link>
        </p>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center bg-zinc-50 px-4 py-10 sm:py-14">
          <div className={cardClass}>
            <p className="animate-pulse text-sm text-zinc-500">Loading…</p>
          </div>
        </main>
      }
    >
      <LoginCard />
    </Suspense>
  );
}
