"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

import {
  cardClass,
  errorListClass,
  inputClass,
  inputErrorClass,
  labelClass,
  primaryButtonClass,
  secondaryLinkClass,
} from "@/components/formStyles";

// All 64 districts of Bangladesh, grouped by division.
const districtsByDivision = [
  {
    division: "Barishal",
    districts: [
      "Barguna",
      "Barishal",
      "Bhola",
      "Jhalokati",
      "Patuakhali",
      "Pirojpur",
    ],
  },
  {
    division: "Chattogram",
    districts: [
      "Bandarban",
      "Brahmanbaria",
      "Chandpur",
      "Chattogram",
      "Cox's Bazar",
      "Cumilla",
      "Feni",
      "Khagrachhari",
      "Lakshmipur",
      "Noakhali",
      "Rangamati",
    ],
  },
  {
    division: "Dhaka",
    districts: [
      "Dhaka",
      "Faridpur",
      "Gazipur",
      "Gopalganj",
      "Kishoreganj",
      "Madaripur",
      "Manikganj",
      "Munshiganj",
      "Narayanganj",
      "Narsingdi",
      "Rajbari",
      "Shariatpur",
      "Tangail",
    ],
  },
  {
    division: "Khulna",
    districts: [
      "Bagerhat",
      "Chuadanga",
      "Jashore",
      "Jhenaidah",
      "Khulna",
      "Kushtia",
      "Magura",
      "Meherpur",
      "Narail",
      "Satkhira",
    ],
  },
  {
    division: "Mymensingh",
    districts: ["Jamalpur", "Mymensingh", "Netrakona", "Sherpur"],
  },
  {
    division: "Rajshahi",
    districts: [
      "Bogura",
      "Chapainawabganj",
      "Joypurhat",
      "Naogaon",
      "Natore",
      "Pabna",
      "Rajshahi",
      "Sirajganj",
    ],
  },
  {
    division: "Rangpur",
    districts: [
      "Dinajpur",
      "Gaibandha",
      "Kurigram",
      "Lalmonirhat",
      "Nilphamari",
      "Panchagarh",
      "Rangpur",
      "Thakurgaon",
    ],
  },
  {
    division: "Sylhet",
    districts: ["Habiganj", "Moulvibazar", "Sunamganj", "Sylhet"],
  },
] as const;

type Role = "user" | "operator";

type FormState = {
  name: string;
  email: string;
  password: string;
  phone: string;
  district: string;
  role: Role;
  farmName: string;
};

type FieldKey = Exclude<keyof FormState, "role">;
type FieldErrors = Partial<Record<FieldKey, string[]>>;

const initialState: FormState = {
  name: "",
  email: "",
  password: "",
  phone: "",
  district: "",
  role: "user",
  farmName: "",
};

function validate(form: FormState): FieldErrors {
  const errors: FieldErrors = {};

  if (!form.name.trim()) {
    errors.name = ["Full name is required"];
  }

  const email = form.email.trim();
  if (!email) {
    errors.email = ["Email is required"];
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = ["Enter a valid email address"];
  }

  const passwordErrors: string[] = [];
  if (!form.password) {
    passwordErrors.push("Password is required");
  } else {
    if (form.password.length < 6) {
      passwordErrors.push("Must be at least 6 characters");
    }
    if (!/[A-Z]/.test(form.password)) {
      passwordErrors.push("Must contain at least one uppercase letter");
    }
    if (!/[a-z]/.test(form.password)) {
      passwordErrors.push("Must contain at least one lowercase letter");
    }
  }
  if (passwordErrors.length > 0) {
    errors.password = passwordErrors;
  }

  if (!form.phone.trim()) {
    errors.phone = ["Phone number is required"];
  }

  if (!form.district) {
    errors.district = ["Please select your district"];
  }

  if (form.role === "operator" && !form.farmName.trim()) {
    errors.farmName = ["Farm / group name is required for operators"];
  }

  return errors;
}

// One selectable row for the Account Type radio group.
function RoleOption({
  value,
  title,
  description,
  checked,
  onSelect,
}: {
  value: Role;
  title: string;
  description: string;
  checked: boolean;
  onSelect: (value: Role) => void;
}) {
  return (
    <label
      className={`flex cursor-pointer items-start gap-3 rounded-lg border bg-white p-3.5 transition-colors has-[:checked]:border-green-600 has-[:checked]:bg-green-50 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-green-600/20 ${
        checked ? "border-green-600" : "border-zinc-200 hover:border-zinc-300"
      }`}
    >
      <input
        type="radio"
        name="role"
        value={value}
        checked={checked}
        onChange={() => onSelect(value)}
        className="mt-0.5 h-4 w-4 shrink-0 accent-green-600"
      />
      <span>
        <span className="block text-sm font-medium text-zinc-900">{title}</span>
        <span className="mt-0.5 block text-xs text-zinc-500">
          {description}
        </span>
      </span>
    </label>
  );
}

export default function RegisterPage() {
  const [form, setForm] = useState<FormState>(initialState);
  const [errors, setErrors] = useState<FieldErrors>({});

  const setField = (field: FieldKey, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    // Clear the field's error as soon as the user starts fixing it.
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const selectRole = (role: Role) => {
    setForm((prev) => ({ ...prev, role }));
    // farmName is only required for operators — drop its error when switching.
    setErrors((prev) => {
      if (!prev.farmName) return prev;
      const next = { ...prev };
      delete next.farmName;
      return next;
    });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    // UI-only for now: no BetterAuth / API call yet.
    const submitted = {
      name: form.name.trim(),
      email: form.email.trim(),
      password: form.password,
      phone: form.phone.trim(),
      district: form.district,
      role: form.role,
      ...(form.role === "operator" ? { farmName: form.farmName.trim() } : {}),
    };
    console.log("[KrishiHaat] Register form submitted:", submitted);
  };

  const fieldError = (field: FieldKey) =>
    errors[field] ? (
      <ul id={`${field}-error`} className={errorListClass}>
        {errors[field]!.map((message) => (
          <li key={message}>{message}</li>
        ))}
      </ul>
    ) : null;

  const inputProps = (field: FieldKey) => ({
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? `${field}-error` : undefined,
  });

  return (
    <main className="flex flex-1 items-center justify-center bg-zinc-50 px-4 py-10 sm:py-14">
      <div className={cardClass}>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
          Create your account
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Farm-fresh harvest, straight to your home.
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          {/* Full Name */}
          <div className="space-y-1.5">
            <label htmlFor="name" className={labelClass}>
              Full Name
            </label>
            <input
              id="name"
              type="text"
              autoComplete="name"
              placeholder="Your full name"
              value={form.name}
              onChange={(event) => setField("name", event.target.value)}
              className={`${inputClass}${errors.name ? ` ${inputErrorClass}` : ""}`}
              {...inputProps("name")}
            />
            {fieldError("name")}
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <label htmlFor="email" className={labelClass}>
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={(event) => setField("email", event.target.value)}
              className={`${inputClass}${errors.email ? ` ${inputErrorClass}` : ""}`}
              {...inputProps("email")}
            />
            {fieldError("email")}
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <label htmlFor="password" className={labelClass}>
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              placeholder="At least 6 characters"
              value={form.password}
              onChange={(event) => setField("password", event.target.value)}
              className={`${inputClass}${errors.password ? ` ${inputErrorClass}` : ""}`}
              {...inputProps("password")}
            />
            <p className="text-xs text-zinc-500">
              At least 6 characters, with one uppercase and one lowercase
              letter.
            </p>
            {fieldError("password")}
          </div>

          {/* Phone */}
          <div className="space-y-1.5">
            <label htmlFor="phone" className={labelClass}>
              Phone
            </label>
            <input
              id="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="01XXXXXXXXX"
              value={form.phone}
              onChange={(event) => setField("phone", event.target.value)}
              className={`${inputClass}${errors.phone ? ` ${inputErrorClass}` : ""}`}
              {...inputProps("phone")}
            />
            {fieldError("phone")}
          </div>

          {/* District (all 64 districts of Bangladesh) */}
          <div className="space-y-1.5">
            <label htmlFor="district" className={labelClass}>
              District
            </label>
            <div className="relative">
              <select
                id="district"
                value={form.district}
                onChange={(event) => setField("district", event.target.value)}
                className={`${inputClass} appearance-none pr-10${errors.district ? ` ${inputErrorClass}` : ""}`}
                {...inputProps("district")}
              >
                <option value="">Select your district</option>
                {districtsByDivision.map((group) => (
                  <optgroup key={group.division} label={group.division}>
                    {group.districts.map((district) => (
                      <option key={district} value={district}>
                        {district}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <svg
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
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
            </div>
            {fieldError("district")}
          </div>

          {/* Account Type (radio — exactly one choice, no Admin option) */}
          <fieldset className="space-y-1.5">
            <legend className={labelClass}>Account Type</legend>
            <div className="space-y-2 pt-1.5">
              <RoleOption
                value="user"
                title="User (Buyer)"
                description="Browse and buy fresh harvest from local farmers"
                checked={form.role === "user"}
                onSelect={selectRole}
              />
              <RoleOption
                value="operator"
                title="Operator (Farmer group)"
                description="List and manage harvest batches for your group"
                checked={form.role === "operator"}
                onSelect={selectRole}
              />
            </div>
          </fieldset>

          {/* Farm / Group Name — only for operators, required in that case */}
          {form.role === "operator" && (
            <div className="space-y-1.5">
              <label htmlFor="farmName" className={labelClass}>
                Farm / Group Name
              </label>
              <input
                id="farmName"
                type="text"
                autoComplete="organization"
                placeholder="e.g. Green Valley Farmers Group"
                value={form.farmName}
                onChange={(event) => setField("farmName", event.target.value)}
                className={`${inputClass}${errors.farmName ? ` ${inputErrorClass}` : ""}`}
                {...inputProps("farmName")}
              />
              {fieldError("farmName")}
            </div>
          )}

          <button type="submit" className={`${primaryButtonClass} mt-2`}>
            Create account
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-zinc-600">
          Already have an account?{" "}
          <Link href="/login" className={secondaryLinkClass}>
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}
