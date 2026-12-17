"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import logo from "@/assets/images/logo.png";
import { useSession } from "@/app/lib/auth-client";
import UserMenu from "@/components/UserMenu";

// Public navigation. Add an "AI Assistant" entry here once that page exists.
const navLinks = [
  { href: "/", label: "Home" },
  { href: "/batches", label: "Harvest Batches" },
  { href: "/about", label: "About" },
];

const loginClasses =
  "rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:border-green-600 hover:text-green-700";

const registerClasses =
  "rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-green-700";

// Logged-in badge: the ImgBB-uploaded photo, or the first letter of the name.
function UserAvatar({
  user,
}: {
  user: { name?: string | null; image?: string | null };
}) {
  if (user.image) {
    return (
      // The image URL host is arbitrary (ImgBB today, Google later), so
      // next/image would need remotePatterns per host — plain img is fine.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={user.image}
        alt={user.name ? `${user.name}'s profile photo` : "Profile photo"}
        className="h-8 w-8 shrink-0 rounded-full object-cover ring-2 ring-green-100"
      />
    );
  }
  const initial = user.name?.trim().charAt(0).toUpperCase() || "?";
  return (
    <span
      aria-hidden="true"
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-green-600 text-sm font-semibold text-white"
    >
      {initial}
    </span>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const { data: session, isPending } = useSession();
  const user = session?.user;

  const linkClasses = (href: string) => {
    const isActive = href === "/" ? pathname === "/" : pathname.startsWith(href);
    return [
      "block rounded-md px-3 py-2 text-sm font-medium transition-colors",
      isActive
        ? "bg-green-50 text-green-700"
        : "text-zinc-600 hover:bg-zinc-50 hover:text-green-700",
    ].join(" ");
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-200 bg-white/95 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Logo + brand — rendered from the root layout, so it is identical on every page */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2"
          onClick={closeMenu}
        >
          <Image
            src={logo}
            alt="KrishiHaat logo"
            width={32}
            height={32}
            className="h-8 w-8 object-contain"
            priority
          />
          <span className="text-xl font-bold tracking-tight text-green-700">
            Krishi<span className="text-zinc-900">Haat</span>
          </span>
        </Link>

        {/* Desktop navigation */}
        <ul className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className={linkClasses(link.href)}>
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        {/* Desktop: session-aware actions (avatar when logged in) */}
        <div className="hidden items-center gap-3 md:flex">
          {!isPending && user ? (
            <UserMenu user={user} variant="desktop" />
          ) : (
            <>
              <Link href="/login" className={loginClasses}>
                Login
              </Link>
              <Link href="/register" className={registerClasses}>
                Register
              </Link>
            </>
          )}
        </div>

        {/* Mobile: avatar (when logged in) + hamburger */}
        <div className="flex items-center gap-2 md:hidden">
          {!isPending && user && <UserMenu user={user} variant="mobile" />}
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            className="rounded-md p-2 text-zinc-700 hover:bg-zinc-100"
          >
            {menuOpen ? (
              <svg
                className="h-6 w-6"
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
            ) : (
              <svg
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            )}
          </button>
        </div>
      </nav>

      {/* Mobile: collapsible menu */}
      {menuOpen && (
        <div className="border-t border-zinc-200 bg-white px-4 py-3 md:hidden">
          <ul className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className={linkClasses(link.href)}
                  onClick={closeMenu}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <div
            className={`mt-3 border-t border-zinc-100 pt-3 ${
              !isPending && user
                ? "flex items-center gap-2"
                : "flex flex-col gap-2"
            }`}
          >
            {!isPending && user ? (
              <>
                <UserAvatar user={user} />
                <span className="truncate text-sm font-medium text-zinc-800">
                  {user.name}
                </span>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className={`${loginClasses} text-center`}
                  onClick={closeMenu}
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className={`${registerClasses} text-center`}
                  onClick={closeMenu}
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
