"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useSession } from "@/app/lib/auth-client";

export default function DashboardPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();

  useEffect(() => {
    if (isPending) return;
    if (!session) {
      router.replace("/login");
      return;
    }
    const role = session.user.role?.trim() || "user";
    const target =
      role === "admin" || role === "operator" ? role : "user";
    router.replace(`/dashboard/${target}`);
  }, [isPending, session, router]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <p className="text-sm text-zinc-500">Redirecting…</p>
    </div>
  );
}
