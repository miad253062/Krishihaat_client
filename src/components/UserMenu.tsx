"use client";

import { useRouter } from "next/navigation";
import type { MenuUser } from "@/types";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { authClient } from "@/app/lib/auth-client";

// Account menu shown in the Navbar for logged-in users.
// Desktop: anchored dropdown. Mobile: centered modal (portalled to
// document.body — the sticky header uses backdrop-blur, which makes it a
// containing block for fixed descendants, so the modal must live outside it).
//
// Profile navigates to /profile. Dashboard and Sign out are still UI-only
// placeholders (console.log) until they're wired with permission.

const placeholder = (label: string) => () => {
  console.log(`[KrishiHaat] ${label} clicked`);
};

function Avatar({ user, size }: { user: MenuUser; size: string }) {
  const initial = user.name?.trim().charAt(0).toUpperCase() || "?";
  if (user.image) {
    return (
      // Arbitrary image host (ImgBB/Google) — plain img avoids remotePatterns.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={user.image}
        alt=""
        className={`${size} shrink-0 rounded-full object-cover ring-2 ring-green-100`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`${size} flex shrink-0 items-center justify-center rounded-full bg-green-600 font-semibold text-white`}
    >
      <span className="text-sm">{initial}</span>
    </span>
  );
}

function MenuItem({
  onClick,
  danger,
  children,
}: {
  onClick: () => void;
  danger?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm font-medium transition-colors ${
        danger
          ? "text-red-600 hover:bg-red-50"
          : "text-zinc-700 hover:bg-zinc-50 hover:text-green-700"
      }`}
    >
      {children}
    </button>
  );
}

function PanelContent({ user, onClose }: { user: MenuUser; onClose: () => void }) {
  const router = useRouter();
  const role = user.role?.trim() || "";
  const roleLabel = role
    ? role.charAt(0).toUpperCase() + role.slice(1)
    : "User";
  const roleBadgeClasses =
    role === "operator"
      ? "bg-green-50 text-green-700"
      : "bg-zinc-100 text-zinc-600";

  return (
    <>
      {/* Identity: full name, email, role */}
      <div className="flex items-center gap-3 px-4 py-3.5">
        <Avatar user={user} size="h-10 w-10" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-zinc-900">
            {user.name}
          </p>
          <p className="truncate text-xs text-zinc-500">{user.email}</p>
          <span
            className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${roleBadgeClasses}`}
          >
            {roleLabel}
          </span>
        </div>
      </div>

      {/* Navigation */}
      <div className="border-t border-zinc-100 px-2 py-2">
        <MenuItem
          onClick={() => {
            placeholder("Dashboard")();
            onClose();
          }}
        >
          <svg
            className="h-4 w-4 shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.8}
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z"
            />
          </svg>
          Dashboard
        </MenuItem>
        <MenuItem
          onClick={() => {
            router.push("/dashboard/profile");
            onClose();
          }}
        >
          <svg
            className="h-4 w-4 shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.8}
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.502 20.118a7.5 7.5 0 0114.996 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.498-1.632z"
            />
          </svg>
          Profile
        </MenuItem>
      </div>

      {/* Sign out */}
      <div className="border-t border-zinc-100 px-2 py-2">
        <MenuItem
          danger
          onClick={async () => {
      await authClient.signOut();
      onClose();
      router.push("/login");
      router.refresh();
    }}
        >
          <svg
            className="h-4 w-4 shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.8}
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9"
            />
          </svg>
          Sign out
        </MenuItem>
      </div>
    </>
  );
}

export default function UserMenu({
  user,
  variant,
}: {
  user: MenuUser;
  variant: "desktop" | "mobile";
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close on outside click or Escape.
  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const close = () => setOpen(false);

  if (variant === "desktop") {
    return (
      <div ref={containerRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-haspopup="true"
          aria-expanded={open}
          aria-label="Account menu"
          className="flex items-center gap-2 rounded-md px-2 py-1.5 transition-colors hover:bg-zinc-100"
        >
          <Avatar user={user} size="h-8 w-8" />
          <span className="max-w-[10rem] truncate text-sm font-medium text-zinc-800">
            {/* First name only in the trigger — full name is in the panel. */}
            {user.name?.trim().split(" ")[0]}
          </span>
          <svg
            className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform ${open ? "rotate-180" : ""}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </button>

        {open && (
          <div className="absolute right-0 top-full z-[70] mt-2 w-64 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xl">
            <PanelContent user={user} onClose={close} />
          </div>
        )}
      </div>
    );
  }

  // Mobile: trigger is the avatar; opens a centered modal (portalled).
  return (
    <div ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="true"
        aria-expanded={open}
        aria-label="Account menu"
        className="rounded-full p-1 transition-colors hover:bg-zinc-100"
      >
        <Avatar user={user} size="h-8 w-8" />
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[70]"
            role="dialog"
            aria-modal="true"
            aria-label="Account menu"
          >
            {/* Backdrop */}
            <div
              className="absolute inset-0 bg-black/40"
              onClick={close}
              aria-hidden="true"
            />
            {/* Modal card */}
            <div className="absolute left-1/2 top-1/2 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-2.5">
                <span className="text-sm font-semibold text-zinc-900">
                  Account
                </span>
                <button
                  type="button"
                  onClick={close}
                  aria-label="Close account menu"
                  className="rounded-md p-1 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-700"
                >
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
              <PanelContent user={user} onClose={close} />
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
