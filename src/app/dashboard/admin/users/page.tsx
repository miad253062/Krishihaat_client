"use client";

import { useEffect, useState, type ChangeEvent } from "react";

import { inputClass } from "@/components/formStyles";

type UserRole = "user" | "operator" | "admin";
type UserStatus = "active" | "blocked";
type RoleFilter = "all" | UserRole;

/** Shape of a registered user as the API will return it later. */
type UserDocument = {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
};

// Mock users — replace with a real API fetch (e.g. GET /api/v1/user) later.
const MOCK_USERS: UserDocument[] = [
  {
    _id: "u1",
    name: "Rahim Uddin",
    email: "rahim.uddin@example.com",
    phone: "01712-345678",
    role: "user",
    status: "active",
    createdAt: "2025-03-12T09:20:00.000Z",
  },
  {
    _id: "u2",
    name: "Karim Mia",
    email: "karim.mia@example.com",
    phone: "01823-456789",
    role: "user",
    status: "blocked",
    createdAt: "2025-05-04T14:05:00.000Z",
  },
  {
    _id: "u3",
    name: "Fatema Akter",
    email: "fatema.akter@example.com",
    phone: "01911-223344",
    role: "operator",
    status: "active",
    createdAt: "2025-06-21T08:45:00.000Z",
  },
  {
    _id: "u4",
    name: "Sabbir Hossain",
    email: "sabbir.hossain@example.com",
    phone: "01677-889900",
    role: "operator",
    status: "active",
    createdAt: "2025-08-02T16:30:00.000Z",
  },
  {
    _id: "u5",
    name: "Nusrat Jahan",
    email: "nusrat.jahan@example.com",
    phone: "01533-112244",
    role: "admin",
    status: "active",
    createdAt: "2025-09-17T11:10:00.000Z",
  },
  {
    _id: "u6",
    name: "Tanvir Ahmed",
    email: "tanvir.ahmed@example.com",
    phone: "01355-667788",
    role: "user",
    status: "active",
    createdAt: "2025-11-29T07:55:00.000Z",
  },
];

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

const roleSelectClass =
  "rounded-md border border-zinc-200 bg-white px-2 py-1 text-xs font-medium text-zinc-700 transition-colors focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/20";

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
  const [users, setUsers] = useState<UserDocument[]>(MOCK_USERS);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [notice, setNotice] = useState<string | null>(null);

  // Fade the inline confirmation out so it never goes stale.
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
      user.phone.replace(/-/g, "").includes(query.replace(/-/g, ""));
    const matchesRole = roleFilter === "all" || user.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const changeRole = (user: UserDocument, role: UserRole) => {
    if (role === user.role) return;

    setUsers((prev) =>
      prev.map((item) => (item._id === user._id ? { ...item, role } : item))
    );
    console.log(`[Manage Users] Role change → ${user.email}: ${user.role} → ${role}`);
    setNotice(`${user.name}'s role changed to ${roleLabel(role)}.`);
  };

  const toggleStatus = (user: UserDocument) => {
    const status: UserStatus = user.status === "active" ? "blocked" : "active";

    setUsers((prev) =>
      prev.map((item) => (item._id === user._id ? { ...item, status } : item))
    );
    console.log(
      `[Manage Users] Status toggle → ${user.email}: ${user.status} → ${status}`
    );
    setNotice(
      status === "blocked"
        ? `${user.name} has been blocked.`
        : `${user.name} has been unblocked.`
    );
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
              role="status"
              className="rounded-lg border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-medium text-green-700"
            >
              {notice}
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
              {visibleUsers.length === 0 && (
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

              {visibleUsers.map((user) => (
                <tr key={user._id}>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-50 text-sm font-semibold text-green-700">
                        {user.name.charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-zinc-900">
                          {user.name}
                        </p>
                        <p className="truncate text-xs text-zinc-500">
                          {user.email}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-zinc-600">
                    {user.phone}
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
                        onChange={(event) =>
                          changeRole(user, event.target.value as UserRole)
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
                    <span
                      className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        user.status === "active"
                          ? "bg-green-50 text-green-700"
                          : "bg-red-50 text-red-600"
                      }`}
                    >
                      {user.status === "active" ? "Active" : "Blocked"}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-zinc-600">
                    {formatDate(user.createdAt)}
                  </td>
                  <td className="px-3 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleStatus(user)}
                      className={
                        user.status === "active"
                          ? blockButtonClass
                          : actionButtonClass
                      }
                    >
                      {user.status === "active" ? "Block" : "Unblock"}
                    </button>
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
