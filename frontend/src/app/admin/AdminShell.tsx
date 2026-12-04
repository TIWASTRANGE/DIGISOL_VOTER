"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { LogOut, Users, Vote } from "lucide-react";
import api from "@/lib/api";
import { Logo } from "@/components/brand";
import { Avatar } from "@/components/ui";

const NAV_ITEMS = [
  { href: "/admin/elections", label: "Elections", icon: Vote },
  { href: "/admin/nominees", label: "Nominee pool", icon: Users },
];

// Token lives in localStorage, so the server can't know it. Server render and hydration use "pending" and
// render the shell + page (Next must be able to render every segment); the browser then decides.
const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
};
const getToken = () => localStorage.getItem("admin_token");
const getServerToken = () => "pending";

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const token = useSyncExternalStore(subscribe, getToken, getServerToken);
  const isLogin = pathname === "/admin/login";
  const [adminName, setAdminName] = useState("Admin");

  useEffect(() => {
    if (isLogin) return;
    if (!getToken()) {
      router.replace("/admin/login");
      return;
    }
    api.get("/auth/me").then((r) => setAdminName(r.data?.username || "Admin")).catch(() => {});
  }, [isLogin, router]);

  if (isLogin) return <>{children}</>;
  if (!token) return null;
  // The ballot preview shows the voter screen full-page, without admin chrome.
  if (pathname.endsWith("/preview")) return <>{children}</>;

  function handleLogout() {
    localStorage.removeItem("admin_token");
    router.push("/admin/login");
  }

  const navLink = (item: (typeof NAV_ITEMS)[number], mobile = false) => {
    const active = pathname.startsWith(item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition focus-visible:ring-4 focus-visible:ring-sky/30 focus-visible:outline-none ${
          active ? "bg-brand-tint text-brand" : "text-muted hover:bg-page hover:text-ink"
        } ${mobile ? "bg-white shadow-soft" : ""} ${mobile && active ? "!bg-brand !text-white" : ""}`}
      >
        <item.icon size={17} /> {item.label}
      </Link>
    );
  };

  return (
    <div className="relative min-h-screen">
      <div className="wash" />
      <header className="relative z-20 mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6 sm:pt-5">
        <div className="flex items-center gap-2 rounded-[22px] border border-white bg-white/85 px-3 py-2.5 shadow-soft backdrop-blur sm:px-4">
          <Link href="/admin/elections" className="rounded-xl focus-visible:ring-4 focus-visible:ring-sky/30 focus-visible:outline-none">
            <Logo />
          </Link>
          <nav aria-label="Admin" className="ml-6 hidden items-center gap-1 sm:flex">
            {NAV_ITEMS.map((i) => navLink(i))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden items-center gap-2.5 rounded-xl bg-page py-1.5 pr-3 pl-1.5 md:flex">
              <Avatar name={adminName} className="h-8 w-8 rounded-lg text-xs" />
              <span className="text-sm font-semibold">{adminName}</span>
            </span>
            <button onClick={handleLogout} className="btn btn-ghost btn-icon" aria-label="Log out" title="Log out">
              <LogOut size={18} />
            </button>
          </div>
        </div>
        <nav aria-label="Admin" className="mt-3 grid grid-cols-2 gap-2 sm:hidden">
          {NAV_ITEMS.map((i) => navLink(i, true))}
        </nav>
      </header>
      <main className="relative z-10 mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
    </div>
  );
}
