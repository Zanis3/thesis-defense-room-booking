"use client";

import { useState } from "react";
import { loginAccount, getCurrentAccount, changePassword } from "@/lib/api";
import { useRouter } from "next/navigation";
import { KeyRound, ShieldAlert, CheckCircle2 } from "lucide-react";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";

export default function Home() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Force Password Change state (ADM-13)
  const [mustChangePasswordModal, setMustChangePasswordModal] = useState(false);
  const [pendingUserSession, setPendingUserSession] = useState<{ email: string; role: string } | null>(null);
  const [currentPasswordInput, setCurrentPasswordInput] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [passwordChangeError, setPasswordChangeError] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const form = event.currentTarget;
    const formData = new FormData(form);

    const email = String(formData.get("email") || "").trim().toLowerCase();
    const password = String(formData.get("password") || "");

    try {
      setLoading(true);

      const result = await loginAccount({
        email,
        password,
      });

      let role = result?.account?.role || result?.user?.role;
      let mustChange = result?.mustChangePassword || result?.account?.mustChangePassword || result?.user?.mustChangePassword;

      if (!role) {
        try {
          const me = await getCurrentAccount();
          role = me?.account?.role;
          if (mustChange === undefined && me?.account?.mustChangePassword) {
            mustChange = me.account.mustChangePassword;
          }
        } catch {
          // fallback if session endpoint has slight latency
        }
      }

      // Check if temporary password requires mandatory change before dashboard access (ADM-13)
      if (mustChange) {
        setPendingUserSession({
          email,
          role: role || "PANEL_MEMBER",
        });
        setCurrentPasswordInput(password);
        setMustChangePasswordModal(true);
        return;
      }

      routeToDashboard(role);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  function routeToDashboard(role?: string) {
    if (role === "PANEL_MEMBER") {
      router.push("/panel-dashboard");
    } else if (role === "ADMIN") {
      router.push("/admin-dashboard");
    } else if (role === "SECRETARY") {
      router.push("/secretary-dashboard");
    } else {
      router.push("/user-dashboard");
    }
  }

  // Handle Force Password Change Submission (ADM-13)
  async function handleForcePasswordChange(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPasswordChangeError("");

    if (newPassword.length < 8) {
      setPasswordChangeError("New password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setPasswordChangeError("New passwords do not match.");
      return;
    }

    try {
      setChangingPassword(true);

      await changePassword({
        currentPassword: currentPasswordInput,
        newPassword,
      });

      setMustChangePasswordModal(false);

      await Swal.fire({
        icon: "success",
        title: "Password Set Successfully!",
        text: "Your personal password has been saved. Redirecting to your dashboard...",
        timer: 2000,
        showConfirmButton: false,
      });

      routeToDashboard(pendingUserSession?.role);
    } catch (err) {
      setPasswordChangeError(
        err instanceof Error ? err.message : "Failed to update password. Please try again."
      );
    } finally {
      setChangingPassword(false);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 font-sans text-zinc-900 dark:bg-[#0a0a0a] dark:text-zinc-100">
      <main id="home" className="grid min-h-screen w-full grid-cols-1 lg:grid-cols-2">
        <section className="relative flex min-h-screen flex-col overflow-hidden bg-indigo-700 px-7 py-9 text-white sm:px-10 sm:py-12 lg:px-12 lg:py-14">
          <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full border border-white/10" />
          <div className="absolute -right-8 -top-8 h-48 w-48 rounded-full border border-white/10" />
          <div className="relative flex h-full flex-col">
            <a href="#home" className="mb-10 inline-flex items-center gap-3" aria-label="DefenseDesk home">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-white">
                <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
                  <path d="M4 20V8l8-5 8 5v12h-6v-7h-4v7H4Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                </svg>
              </span>
              <span className="text-lg font-bold tracking-tight">DefenseDesk</span>
            </a>
            <h1 className="mt-8 max-w-lg text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
              Make your defense day <span className="text-indigo-200">official.</span>
            </h1>
            <p className="mt-5 max-w-md text-base leading-7 text-indigo-100/90">
              Request a room, coordinate with your department, and keep the final schedule close at hand.
            </p>

            <div className="mt-10 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.15em] text-indigo-200">Department schedule</p>
                  <p className="mt-1 text-lg font-semibold">Defense rooms</p>
                </div>
                <span className="rounded-full bg-emerald-300/15 px-3 py-1 text-xs font-medium text-emerald-200">3 rooms</span>
              </div>
              <div className="mt-6 space-y-3">
                {[
                  { room: "Room 204", time: "9:00 AM · Available", state: "Open" },
                  { room: "Room 310", time: "11:30 AM · Pending review", state: "Pending" },
                  { room: "Seminar Hall", time: "2:00 PM · Scheduled", state: "Booked" },
                ].map((item) => (
                  <div key={item.room} className="flex items-center justify-between rounded-xl bg-white/10 px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-indigo-100">
                        <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
                          <path d="M4 20V7h16v13M2 20h20M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 3h8v4H8V3Z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </span>
                      <div>
                        <p className="text-sm font-semibold">{item.room}</p>
                        <p className="mt-0.5 text-xs text-indigo-100/75">{item.time}</p>
                      </div>
                    </div>
                    <span className="hidden rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-indigo-50 sm:inline">{item.state}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="flex min-h-screen items-center justify-center px-6 py-12 sm:px-10 lg:px-16">
          <form id="login" className="w-full max-w-xl rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-zinc-900 sm:p-7" onSubmit={handleLogin}>
            <div className="mb-6">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-400">Welcome back</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight">Sign in</h2>
              <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">Access your room requests and schedule.</p>
            </div>
            <label htmlFor="login-email" className="mb-1.5 block text-sm font-medium">Email address</label>
            <input id="login-email" name="email" type="email" autoComplete="email" placeholder="you@umak.edu.ph" className="mb-4 h-11 w-full rounded-lg border border-zinc-200 bg-white px-3.5 text-sm outline-none transition placeholder:text-zinc-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 dark:border-white/10 dark:bg-zinc-950 dark:focus:border-indigo-400" required />
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="login-password" className="text-sm font-medium">Password</label>
              <a href="#login" className="text-xs font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400">Forgot password?</a>
            </div>
            <input id="login-password" name="password" type="password" autoComplete="current-password" placeholder="Enter your password" className="h-11 w-full rounded-lg border border-zinc-200 bg-white px-3.5 text-sm outline-none transition placeholder:text-zinc-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 dark:border-white/10 dark:bg-zinc-950 dark:focus:border-indigo-400" required />

            {/* error message */}
            {error && (
              <p className="mt-3 text-sm text-red-600" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-5 h-11 w-full rounded-lg bg-indigo-600 text-sm font-semibold text-white transition hover:bg-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/25 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign in to your account"}
            </button>
            <p className="mt-4 text-center text-xs text-zinc-500 dark:text-zinc-400">Use your university account to continue.</p>
            <p className="mt-3 text-center text-sm text-zinc-500 dark:text-zinc-400">
              Don&apos;t have an account?{" "}
              <a
                href="/register"
                className="font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
              >
                Register
              </a>
            </p>
          </form>

        </section>
      </main>

      {/* ========================================================= */}
      {/* FORCE PASSWORD CHANGE INTERCEPT MODAL (ADM-13)            */}
      {/* ========================================================= */}
      {mustChangePasswordModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-zinc-950/70 p-4 backdrop-blur-sm sm:p-6"
        >
          <div className="relative w-full max-w-md rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-zinc-900">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
                <KeyRound className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold">Password Change Required</h3>
                <p className="text-xs text-zinc-500">First-time login security verification</p>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
              <p className="font-semibold flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4" />
                <span>Temporary Password Detected</span>
              </p>
              <p className="mt-1 leading-4 text-amber-800/90 dark:text-amber-300/90">
                You logged in with a temporary password provided by your system administrator. You must set a new personal password before you can access your dashboard.
              </p>
            </div>

            <form onSubmit={handleForcePasswordChange} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                  New Password (minimum 8 characters) <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new personal password"
                  className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 text-xs sm:text-sm outline-none focus:border-indigo-600 focus:bg-white dark:border-white/10 dark:bg-zinc-800/50 dark:focus:border-indigo-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                  Confirm New Password <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  required
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Re-enter your new password"
                  className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 text-xs sm:text-sm outline-none focus:border-indigo-600 focus:bg-white dark:border-white/10 dark:bg-zinc-800/50 dark:focus:border-indigo-400"
                />
              </div>

              {passwordChangeError && (
                <p className="text-xs text-red-500" role="alert">
                  {passwordChangeError}
                </p>
              )}

              <button
                type="submit"
                disabled={changingPassword}
                className="mt-2 h-11 w-full rounded-xl bg-indigo-600 text-xs sm:text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/25 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {changingPassword ? "Setting New Password..." : "Set Password & Enter Dashboard"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
