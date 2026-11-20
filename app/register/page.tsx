"use client";

import { useState } from "react";
import { registerAccount } from "@/lib/api";
import Link from "next/link";

export default function Home() {


const [message, setMessage] = useState("");
const [error, setError] = useState("");
const [loading, setLoading] = useState(false);

async function handleRegister(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage("");
    setError("");

    const form = event.currentTarget;
    const formData = new FormData(form);

    const lastName = String(formData.get("lastName") || "").trim();
    const firstName = String(formData.get("firstName") || "").trim();
    const email = String(formData.get("email") || "").trim().toLowerCase();
    const password = String(formData.get("password") || "");
    const confirmPassword = String(formData.get("confirmPassword") || "");

    if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
    }

    if (!email.endsWith("@umak.edu.ph")) {
        setError("Please use your @umak.edu.ph email address.");
        return;
    }

    try {
        setLoading(true);

        const result = await registerAccount({
            firstName,
            lastName,
            email,
            password,
        });

        setMessage(result.message);
        form.reset();
    } catch (err) {
        setError(
            err instanceof Error ? err.message : "Something went wrong."
        );
    } finally {
        setLoading(false);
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
                    <form id="register" className="w-full max-w-xl rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-zinc-900 sm:p-7" onSubmit={handleRegister}>
                        <div className="mb-6">
                            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-400">Create an account</p>
                            <h2 className="mt-2 text-2xl font-semibold tracking-tight">Register</h2>
                            <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">Access your room requests and schedule.</p>
                        </div>
                        <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label htmlFor="register-last-name" className="mb-1.5 block text-sm font-medium">Last name</label>
                                <input id="register-last-name" name="lastName" type="text" autoComplete="family-name" placeholder="Dela Cruz" className="h-11 w-full rounded-lg border border-zinc-200 bg-white px-3.5 text-sm outline-none transition placeholder:text-zinc-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 dark:border-white/10 dark:bg-zinc-950 dark:focus:border-indigo-400" />
                            </div>
                            <div>
                                <label htmlFor="register-first-name" className="mb-1.5 block text-sm font-medium">First name</label>
                                <input id="register-first-name" name="firstName" type="text" autoComplete="given-name" placeholder="Juan" className="h-11 w-full rounded-lg border border-zinc-200 bg-white px-3.5 text-sm outline-none transition placeholder:text-zinc-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 dark:border-white/10 dark:bg-zinc-950 dark:focus:border-indigo-400" />
                            </div>
                        </div>
                        <label htmlFor="register-email" className="mb-1.5 block text-sm font-medium">Email address</label>
                        <input id="register-email" name="email" type="email" autoComplete="email" placeholder="you@university.edu" className="mb-4 h-11 w-full rounded-lg border border-zinc-200 bg-white px-3.5 text-sm outline-none transition placeholder:text-zinc-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 dark:border-white/10 dark:bg-zinc-950 dark:focus:border-indigo-400" />
                        <div className="mb-1.5 flex items-center justify-between">
                            <label htmlFor="register-password" className="text-sm font-medium">Password</label>
                        </div>
                        <input id="register-password" name="password" type="password" autoComplete="new-password" placeholder="Create a password" className="mb-4 h-11 w-full rounded-lg border border-zinc-200 bg-white px-3.5 text-sm outline-none transition placeholder:text-zinc-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 dark:border-white/10 dark:bg-zinc-950 dark:focus:border-indigo-400" />
                        <label htmlFor="register-confirm-password" className="mb-1.5 block text-sm font-medium">Confirm password</label>
                        <input id="register-confirm-password" name="confirmPassword" type="password" autoComplete="new-password" placeholder="Re-enter your password" className="h-11 w-full rounded-lg border border-zinc-200 bg-white px-3.5 text-sm outline-none transition placeholder:text-zinc-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 dark:border-white/10 dark:bg-zinc-950 dark:focus:border-indigo-400" />

                        {/* error message */}
                        {error && (
                            <p className="mt-3 text-sm text-red-500">
                                {error}
                            </p>
                        )}

                        {message && (
                            <p className="mt-3 text-sm text-green-600">
                                {message}
                            </p>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="mt-5 h-11 w-full rounded-lg bg-indigo-600 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {loading ? "Creating account..." : "Register your account"}
                        </button>
                        <p className="mt-4 text-center text-xs text-zinc-500 dark:text-zinc-400">Use your university account to continue.</p>
                        <p className="mt-3 text-center text-sm text-zinc-500 dark:text-zinc-400">
                            Already have an account?{" "}
                            <Link
                                href="/"
                                className="font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
                            >
                                Log in
                            </Link>
                        </p>
                    </form>

                </section>
            </main>
        </div>
    );
}
