"use client";

import { useRouter } from "next/navigation";

export default function TopBar({ title, roleLabel, name }: { title: string; roleLabel: string; name: string }) {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="border-b border-ink/10 bg-white">
      <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-ink/40">{roleLabel}</p>
          <h1 className="font-display text-xl">{title}</h1>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-ink/70">{name}</span>
          <button onClick={handleLogout} className="btn-ghost text-sm">
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}
