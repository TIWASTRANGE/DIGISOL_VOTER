"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, Lock, User, AlertCircle } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { Logo, PodiumIllustration } from "@/components/brand";
import { Spinner } from "@/components/ui";

export default function AdminLogin() {
  const router = useRouter();
  const [form, setForm] = useState({ username: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.post("/auth/login", form);
      localStorage.setItem("admin_token", data.token);
      router.push("/admin/elections");
    } catch (err) {
      const status = (err as { response?: { status?: number } }).response?.status;
      setError(status === 401 ? "That username and password don't match. Try again." : apiError(err, "Sign-in failed. Try again."));
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.05fr]">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-brand-dark to-brand p-12 text-white lg:flex lg:flex-col">
        <div className="absolute inset-x-0 top-0 h-1.5 bg-sky" aria-hidden="true" />
        <div
          className="absolute -right-32 -bottom-32 h-[28rem] w-[28rem] rounded-full bg-sky/20 blur-3xl"
          aria-hidden="true"
        />
        <Logo onDark />
        <div className="relative my-auto">
          <h2 className="max-w-md text-4xl leading-tight font-extrabold tracking-tight">
            Run the vote. Then watch the room light up.
          </h2>
          <p className="mt-4 max-w-sm text-white/80">
            Set up categories, hand out vouchers and reveal the winners live on the big screen.
          </p>
          <div className="mt-14 max-w-sm">
            <PodiumIllustration onDark />
          </div>
        </div>
        <p className="relative text-sm text-white/70">© DIGISOL GROUP</p>
      </aside>

      {/* Form */}
      <main className="relative flex flex-col px-4 py-6 sm:px-10">
        <div className="wash lg:hidden" />
        <div className="relative flex items-center justify-between">
          <span className="lg:hidden">
            <Logo />
          </span>
          <Link href="/" className="btn btn-ghost btn-sm ml-auto">
            <ArrowLeft size={16} /> Back to voting
          </Link>
        </div>

        <div className="relative my-auto w-full max-w-md self-center py-10">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Welcome back</h1>
          <p className="mt-2 text-muted">Sign in to manage elections and results.</p>

          <form onSubmit={handleSubmit} className="card mt-8 space-y-5 p-6 sm:p-8" noValidate>
            {error && (
              <p role="alert" className="flex items-start gap-2 rounded-2xl bg-danger-bg p-3.5 text-sm font-medium text-danger-text">
                <AlertCircle size={18} className="mt-0.5 shrink-0" /> {error}
              </p>
            )}

            <div className="space-y-1.5">
              <label htmlFor="username" className="text-sm font-bold">
                Username
              </label>
              <div className="relative">
                <User size={18} className="absolute top-1/2 left-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                <input
                  id="username"
                  autoComplete="username"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  className={`input pl-11 ${error ? "input-invalid" : ""}`}
                  required
                  autoFocus
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="text-sm font-bold">
                Password
              </label>
              <div className="relative">
                <Lock size={18} className="absolute top-1/2 left-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className={`input pr-12 pl-11 ${error ? "input-invalid" : ""}`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute top-1/2 right-2 grid h-9 w-9 -translate-y-1/2 cursor-pointer place-items-center rounded-xl text-muted hover:bg-page hover:text-ink"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !form.username || !form.password}
              className="btn btn-primary btn-lg w-full"
            >
              {loading ? (
                <>
                  <Spinner /> Signing in…
                </>
              ) : (
                "Sign in"
              )}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
