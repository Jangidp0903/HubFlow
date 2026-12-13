"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Boxes,
  Building2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { PwaInstallButton } from "@/components/pwa/PwaInstallButton";
import { useToast } from "@/components/ui/ToastProvider";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginForm() {
  const router = useRouter();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleForgotPassword = () => {
    toast.info(
      "Password Reset",
      "Contact your Hub Administrator to reset your account password."
    );
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !EMAIL_PATTERN.test(trimmedEmail)) {
      toast.error("Validation Error", "Please enter a valid work email.");
      return;
    }

    if (password.trim().length < 6) {
      toast.error(
        "Validation Error",
        "Password must be at least 6 characters."
      );
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmedEmail,
          password,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        user?: { name?: string };
      };

      if (!response.ok) {
        toast.error(
          "Sign in failed",
          data.error ?? "Unable to sign in. Please try again."
        );
        setSubmitting(false);
        return;
      }

      toast.success(
        "Signed in successfully",
        data.user?.name
          ? `Welcome back, ${data.user.name}.`
          : "Welcome back to HubFlow."
      );
      router.replace("/");
      router.refresh();
    } catch {
      toast.error(
        "Connection Error",
        "Network error. Please check your connection."
      );
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-dvh w-full overflow-x-clip bg-[#F7F9FA] text-[#1F2937]">
      {/* Left Welcome & Access Panel */}
      <aside className="hidden w-[44%] flex-col justify-between border-r border-[#115447] bg-[#166B5B] p-10 text-white lg:flex xl:p-12">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/25 bg-[#115447] text-white">
            <Boxes className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-bold tracking-tight text-white">
              HubFlow
            </p>
            <p className="text-xs text-[#D1FAE5]">Hub Management System</p>
          </div>
        </div>

        <div className="max-w-sm">
          <span className="inline-flex items-center gap-2 rounded-md border border-white/20 bg-[#115447] px-2.5 py-1 text-[11px] font-semibold tracking-wide text-[#D1FAE5] uppercase">
            <ShieldCheck className="h-3.5 w-3.5 text-[#6EE7B7]" />
            Admin · Manager · Operator
          </span>
          <h1 className="mt-4 text-3xl leading-tight font-bold tracking-tight text-white">
            Welcome back to HubFlow
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#D1FAE5]">
            Sign in with your assigned role to manage hub fleet operations,
            daily vehicle movements, and reports.
          </p>
        </div>

        <div className="flex items-center justify-between border-t border-white/15 pt-5 text-xs text-[#D1FAE5]">
          <span className="inline-flex items-center gap-2">
            <Building2 className="h-4 w-4 text-[#A7F3D0]" />
            Multi-Hub Portal
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#6EE7B7]" />
            System Online
          </span>
        </div>
      </aside>

      {/* Right Login Form Panel */}
      <main className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-6 sm:p-6">
        <div className="w-full max-w-[400px]">
          {/* Mobile Brand Header */}
          <div className="mb-5 flex items-center justify-between lg:hidden">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#166B5B] text-white">
                <Boxes className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#1F2937]">HubFlow</p>
                <p className="text-[11px] text-[#6B7280]">
                  Hub Management System
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-[#E5E7EB] bg-white p-5 sm:p-7">
            <div className="border-b border-[#E5E7EB] pb-5">
              <p className="text-[11px] font-semibold tracking-wider text-[#166B5B] uppercase">
                Account Sign In
              </p>
              <h2 className="mt-1 text-xl font-bold tracking-tight text-[#1F2937]">
                Sign in to your account
              </h2>
              <p className="mt-1 text-xs text-[#6B7280]">
                Enter your work email and password to continue.
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              noValidate
              className="mt-5 space-y-4"
            >
              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1.5 block text-xs font-semibold text-[#374151]"
                >
                  Work Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@hubflow.in"
                    className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-[#F7F9FA] pr-3 pl-9 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#166B5B] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-semibold text-[#374151]"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="cursor-pointer text-xs font-medium text-[#166B5B] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-[#F7F9FA] pr-10 pl-9 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#166B5B] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#6B7280] hover:text-[#1F2937]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#166B5B] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#115447] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="h-4 w-4" />
                      <span>Sign In</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          <PwaInstallButton variant="login" />
        </div>
      </main>
    </div>
  );
}
