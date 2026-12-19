"use client";

import { useEffect, useState, type ChangeEvent } from "react";

import { useSession } from "@/app/lib/auth-client";
import { inputClass } from "@/components/formStyles";

type UserRole = "user" | "operator" | "admin";
type RoleFilter = "all" | UserRole;

/** Matches the `user` document returned by GET /api/v1/user. */
type UserDocument = {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  isBlocked?: boolean;
  isVerified?: boolean;
  image?: string;
  createdAt: string;
  updatedAt: string;
};

type Notice = {
  kind: "success" | "error";
  text: string;
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
};

/** Calls the Manage Users API and resolves with `data`, or throws the server message. */
async function userRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, init);
  const body = (await response.json().catch(() => null)) as ApiResponse<T> | null;

  if (!response.ok || !body?.success) {
    throw new Error(body?.message || `Request failed (${response.status}).`);
  }

  return body.data;
}

const ROLES: UserRole[] = ["user", "operator", "admin"];

const ROLE_FILTERS: { value: RoleFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "user", label: "User" },
  { value: "operator", label: "Operator" },
  { value: "admin", label: "Admin" },
];

const panelClass =
  "rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6";

const actionButtonClass =
  "rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-600 transition-colors hover:border-green-600 hover:text-green-700";

const blockButtonClass = `${actionButtonClass} hover:border-red-300 hover:text-red-600`;

const verifyButtonClass = `${actionButtonClass} border-green-600 bg-green-50 text-green-700`;

const roleSelectClass =
  "rounded-md border border-zinc-200 bg-white px-2 py-1 text-xs font-medium text-zinc-700 transition-colors focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/20 disabled:cursor-not-allowed disabled:opacity-50";

const roleLabel = (role: UserRole) => role.charAt(0).toUpperCase() + role.slice(1);

const roleBadgeClass: Record<UserRole, string> = {
  user: "bg-zinc-100 text-zinc-600",
  operator: "bg-green-50 text-green-700",
  admin: "bg-green-600 text-white",
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

export default function ManageUsersPage() {
  const { data: session } = useSession();
  const sessionUser = session?.user;

  const [users, setUsers] = useState<UserDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [pendingIds, setPendingIds] = useState<string[]>([]);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");

  useEffect(() => {
    let cancelled = false;

    const loadUsers = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const data = await userRequest<UserDocument[]>("/api/v1/user");
        if (!cancelled) setUsers(data);
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : "Failed to load users."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadUsers();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  // Fade the inline message out so it never goes stale.
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3000);
    return () => clearTimeout(timer);
  }, [notice]);

  const total = users.length;
  const buyerCount = users.filter((user) => user.role === "user").length;
  const operatorCount = users.filter((user) => user.role === "operator").length;
  const adminCount = users.filter((user) => user.role === "admin").length;

  const query = search.trim().toLowerCase();
  const visibleUsers = users.filter((user) => {
    const matchesSearch =
      !query ||
      user.name.toLowerCase().includes(query) ||
      user.email.toLowerCase().includes(query) ||
      (user.phone ?? "").replace(/-/g, "").includes(query.replace(/-/g, ""));
    const matchesRole = roleFilter === "all" || user.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  /** The signed-in admin's own row — its role/status controls stay locked. */
  const isSelfRow = (user: UserDocument) =>
    !!sessionUser &&
    (user._id === sessionUser.id || user.email === sessionUser.email);

  /** Tells the API who is calling so it can refuse self role changes / self-blocking. */
  const patchHeaders = () => ({
    "Content-Type": "application/json",
    ...(sessionUser
      ? { "X-User-Id": sessionUser.id, "X-User-Email": sessionUser.email }
      : {}),
  });

  const changeRole = async (user: UserDocument, role: UserRole) => {
    if (
      role === user.role ||
      pendingIds.includes(user._id) ||
      isSelfRow(user)
    )
      return;

    setPendingIds((prev) => [...prev, user._id]);
    try {
      const updated = await userRequest<UserDocument>(
        `/api/v1/user/${user._id}`,
        {
          method: "PATCH",
          headers: patchHeaders(),
          body: JSON.stringify({ role }),
        }
      );
      setUsers((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
      setNotice({
        kind: "success",
        text: `${updated.name}'s role changed to ${roleLabel(updated.role)}.`,
      });
    } catch (err) {
      setNotice({
        kind: "error",
        text: err instanceof Error ? err.message : "Failed to change role.",
      });
    } finally {
      setPendingIds((prev) => prev.filter((id) => id !== user._id));
    }
  };

  const toggleStatus = async (user: UserDocument) => {
    if (pendingIds.includes(user._id) || isSelfRow(user)) return;

    setPendingIds((prev) => [...prev, user._id]);
    try {
      const updated = await userRequest<UserDocument>(
        `/api/v1/user/${user._id}`,
        {
          method: "PATCH",
          headers: patchHeaders(),
          body: JSON.stringify({ isBlocked: !user.isBlocked }),
        }
      );
      setUsers((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
      setNotice({
        kind: "success",
        text: updated.isBlocked
          ? `${updated.name} has been blocked.`
          : `${updated.name} has been unblocked.`,
      });
    } catch (err) {
      setNotice({
        kind: "error",
        text: err instanceof Error ? err.message : "Failed to update status.",
      });
    } finally {
      setPendingIds((prev) => prev.filter((id) => id !== user._id));
    }
  };

  const toggleVerified = async (user: UserDocument) => {
    if (pendingIds.includes(user._id)) return;

    setPendingIds((prev) => [...prev, user._id]);
    try {
      const updated = await userRequest<UserDocument>(
        `/api/v1/user/${user._id}`,
        {
          method: "PATCH",
          headers: patchHeaders(),
          body: JSON.stringify({ isVerified: !user.isVerified }),
        }
      );
      setUsers((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
      setNotice({
        kind: "success",
        text: updated.isVerified
          ? `${updated.name} is now a verified operator.`
          : `${updated.name}'s verification was removed.`,
      });
    } catch (err) {
      setNotice({
        kind: "error",
        text: err instanceof Error ? err.message : "Failed to update verification.",
      });
    } finally {
      setPendingIds((prev) => prev.filter((id) => id !== user._id));
    }
  };

  const handleSearch = (event: ChangeEvent<HTMLInputElement>) =>
    setSearch(event.target.value);

  const clearFilters = () => {
    setSearch("");
    setRoleFilter("all");
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
          Manage Users
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          View registered users, manage roles, and control account access.
        </p>
      </header>

      {/* Quick stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Total Users", value: total },
          { label: "Buyers/Users", value: buyerCount },
          { label: "Operators", value: operatorCount },
          { label: "Admins", value: adminCount },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-zinc-200 bg-white px-4 py-3 shadow-sm"
          >
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              {stat.label}
            </p>
            <p className="mt-1 text-xl font-bold tracking-tight text-zinc-900">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Search + role filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          value={search}
          onChange={handleSearch}
          placeholder="Search by name, email or phone…"
          aria-label="Search users"
          className={`${inputClass} sm:max-w-xs`}
        />

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by role">
          {ROLE_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => setRoleFilter(filter.value)}
              aria-pressed={roleFilter === filter.value}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                roleFilter === filter.value
                  ? "border-green-600 bg-green-50 text-green-700"
                  : "border-zinc-200 bg-white text-zinc-600 hover:border-green-600 hover:text-green-700"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {/* Users table */}
      <section className={`${panelClass} min-w-0`}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-zinc-900">
            Registered Users{" "}
            <span className="font-normal text-zinc-500">
              ({visibleUsers.length}/{total})
            </span>
          </h2>
          {notice && (
            <p
              role={notice.kind === "error" ? "alert" : "status"}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                notice.kind === "error"
                  ? "border-red-200 bg-red-50 text-red-700"
                  : "border-green-200 bg-green-50 text-green-700"
              }`}
            >
              {notice.text}
            </p>
          )}
        </div>

        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-3 py-3 font-medium">User</th>
                <th className="px-3 py-3 font-medium">Phone</th>
                <th className="px-3 py-3 font-medium">Role</th>
                <th className="px-3 py-3 font-medium">Status</th>
                <th className="px-3 py-3 font-medium">Joined</th>
                <th className="px-3 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {loading && (
                <tr>
                  <td
                    colSpan={6}
                    className="animate-pulse px-3 py-8 text-center text-sm text-zinc-500"
                  >
                    Loading users…
                  </td>
                </tr>
              )}

              {!loading && loadError && (
                <tr>
                  <td colSpan={6} className="px-3 py-8 text-center text-sm">
                    <p role="alert" className="text-red-600">
                      {loadError}
                    </p>
                    <button
                      type="button"
                      onClick={() => setReloadKey((key) => key + 1)}
                      className={`${actionButtonClass} mt-3`}
                    >
                      Retry
                    </button>
                  </td>
                </tr>
              )}

              {!loading && !loadError && visibleUsers.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-3 py-8 text-center text-sm text-zinc-500"
                  >
                    No users match your search.
                    <button
                      type="button"
                      onClick={clearFilters}
                      className={`${actionButtonClass} ml-2`}
                    >
                      Clear filters
                    </button>
                  </td>
                </tr>
              )}

              {!loading &&
                !loadError &&
                visibleUsers.map((user) => (
                  <tr key={user._id}>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-50 text-sm font-semibold text-green-700">
                          {user.name.charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 font-medium text-zinc-900">
                            <span className="truncate">{user.name}</span>
                            {isSelfRow(user) && (
                              <span
                                title="This is your own account"
                                className="shrink-0 rounded-full bg-green-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-green-700"
                              >
                                You
                              </span>
                            )}
                          </p>
                          <p className="truncate text-xs text-zinc-500">
                            {user.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-zinc-600">
                      {user.phone || "—"}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${roleBadgeClass[user.role]}`}
                        >
                          {roleLabel(user.role)}
                        </span>
                        <select
                          value={user.role}
                          aria-label={`Change role for ${user.name}`}
                          disabled={
                            pendingIds.includes(user._id) || isSelfRow(user)
                          }
                          onChange={(event) =>
                            void changeRole(user, event.target.value as UserRole)
                          }
                          className={roleSelectClass}
                        >
                          {ROLES.map((role) => (
                            <option key={role} value={role}>
                              {role}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            user.isBlocked
                              ? "bg-red-50 text-red-600"
                              : "bg-green-50 text-green-700"
                          }`}
                        >
                          {user.isBlocked ? "Blocked" : "Active"}
                        </span>
                        {user.role === "operator" && (
                          <span
                            className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              user.isVerified
                                ? "bg-green-50 text-green-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {user.isVerified ? "Verified" : "Unverified"}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-zinc-600">
                      {formatDate(user.createdAt)}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => void toggleStatus(user)}
                          disabled={
                            pendingIds.includes(user._id) || isSelfRow(user)
                          }
                          className={`${user.isBlocked ? actionButtonClass : blockButtonClass} disabled:cursor-not-allowed disabled:opacity-50`}
                        >
                          {user.isBlocked ? "Unblock" : "Block"}
                        </button>
                        {user.role === "operator" && (
                          <button
                            type="button"
                            onClick={() => void toggleVerified(user)}
                            disabled={pendingIds.includes(user._id)}
                            className={`${user.isVerified ? actionButtonClass : verifyButtonClass} disabled:cursor-not-allowed disabled:opacity-50`}
                          >
                            {user.isVerified ? "Unverify" : "Verify"}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
