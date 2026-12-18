"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Boxes,
  CirclePlus,
  ClipboardList,
  CreditCard,
  House,
  LayoutGrid,
  ListOrdered,
  LogOut,
  Menu,
  Package,
  ShoppingBag,
  Sprout,
  User,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";

import logo from "@/assets/images/logo.png";
import { authClient, useSession } from "@/app/lib/auth-client";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

const navByRole: Record<string, NavItem[]> = {
  user: [
    { href: "/dashboard/user", label: "Overview", icon: LayoutGrid },
    { href: "/dashboard/user/orders", label: "My Orders", icon: ShoppingBag },
    {
      href: "/dashboard/user/payments",
      label: "Payment History",
      icon: CreditCard,
    },
    { href: "/dashboard/profile", label: "My Profile", icon: User },
  ],
  operator: [
    { href: "/dashboard/operator", label: "Overview", icon: LayoutGrid },
    { href: "/dashboard/operator/batches", label: "My Batches", icon: Boxes },
    {
      href: "/dashboard/operator/add-batch",
      label: "Add Batch",
      icon: CirclePlus,
    },
    {
      href: "/dashboard/operator/orders",
      label: "Batch Orders",
      icon: ClipboardList,
    },
    { href: "/dashboard/profile", label: "My Profile", icon: User },
  ],
  admin: [
    { href: "/dashboard/admin", label: "Overview", icon: LayoutGrid },
    { href: "/dashboard/admin/users", label: "Manage Users", icon: Users },
    { href: "/dashboard/admin/crops", label: "Manage Crops", icon: Sprout },
    { href: "/dashboard/admin/batches", label: "All Batches", icon: Package },
    { href: "/dashboard/admin/orders", label: "All Orders", icon: ListOrdered },
    { href: "/dashboard/profile", label: "My Profile", icon: User },
  ],
};

function SidebarPanel({
  items,
  pathname,
  onNavigate,
  onSignOut,
  onClose,
}: {
  items: NavItem[];
  pathname: string;
  onNavigate: () => void;
  onSignOut: () => void;
  onClose?: () => void;
}) {
  return (
    <>
      <div className="flex h-16 items-center justify-between gap-2 border-b border-zinc-200 px-4">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center gap-2"
        >
          <Image
            src={logo}
            alt="KrishiHaat logo"
            width={32}
            height={32}
            className="h-8 w-8 object-contain"
          />
          <span className="text-lg font-bold tracking-tight text-green-700">
            Krishi<span className="text-zinc-900">Haat</span>
          </span>
        </Link>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dashboard menu"
            className="rounded-md p-2 text-zinc-700 hover:bg-zinc-100 md:hidden"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="space-y-1">
          {items.map((item) => {
            const isActive = pathname === item.href;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-green-50 text-green-700"
                      : "text-zinc-600 hover:bg-zinc-50 hover:text-green-700"
                  }`}
                >
                  <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-zinc-200 px-3 py-3">
        <button
          type="button"
          onClick={onSignOut}
          className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-red-600"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Sign Out
        </button>
        <Link
          href="/"
          onClick={onNavigate}
          className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-green-700"
        >
          <House className="h-4 w-4" aria-hidden="true" />
          Back to Home
        </Link>
      </div>
    </>
  );
}

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!isPending && !session) router.replace("/login");
  }, [isPending, session, router]);

  if (isPending || !session) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-sm text-zinc-500">Loading…</p>
      </div>
    );
  }

  const user = session.user;
  const role = user.role?.trim() || "user";
  const items = navByRole[role] ?? navByRole.user;
  const roleLabel = role.charAt(0).toUpperCase() + role.slice(1);
  const roleBadgeClasses =
    role === "operator"
      ? "bg-green-50 text-green-700"
      : role === "admin"
        ? "bg-amber-50 text-amber-700"
        : "bg-zinc-100 text-zinc-600";
  const initial =
    user.name?.trim().charAt(0).toUpperCase() || "?";

  const closeDrawer = () => setDrawerOpen(false);

  const handleSignOut = async () => {
    await authClient.signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-zinc-50">
      {drawerOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-zinc-900/40 md:hidden"
            onClick={closeDrawer}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-zinc-200 bg-white md:hidden">
            <SidebarPanel
              items={items}
              pathname={pathname}
              onNavigate={closeDrawer}
              onSignOut={handleSignOut}
              onClose={closeDrawer}
            />
          </aside>
        </>
      )}

      <aside className="fixed bottom-0 left-0 top-0 z-40 hidden w-64 flex-col border-r border-zinc-200 bg-white md:flex">
        <SidebarPanel
          items={items}
          pathname={pathname}
          onNavigate={closeDrawer}
          onSignOut={handleSignOut}
        />
      </aside>

      <div className="md:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-zinc-200 bg-white px-4 backdrop-blur sm:px-6">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open dashboard menu"
            aria-expanded={drawerOpen}
            className="rounded-md p-2 text-zinc-700 hover:bg-zinc-100 md:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="ml-auto flex items-center gap-3">
            <div className="min-w-0 text-right">
              <p className="truncate text-sm font-semibold text-zinc-900">
                {user.name}
              </p>
              <span
                className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${roleBadgeClasses}`}
              >
                {roleLabel}
              </span>
            </div>
            {user.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.image}
                alt={user.name ? `${user.name}'s profile photo` : "Profile photo"}
                className="h-9 w-9 shrink-0 rounded-full object-cover ring-2 ring-green-100"
              />
            ) : (
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-600 text-sm font-semibold text-white"
              >
                {initial}
              </span>
            )}
          </div>
        </header>

        <div className="px-4 py-6 sm:px-6 lg:px-8">{children}</div>
      </div>
    </div>
  );
}
