"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";

import { authClient } from "@/app/lib/auth-client";
import { uploadToImgbb } from "@/app/lib/imgbb";
import { toast } from "react-toastify";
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

  // District is an operator-only field (hidden for general users).
  if (form.role === "operator" && !form.district) {
    errors.district = ["District is required for operators"];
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
  const router = useRouter();
  const [form, setForm] = useState<FormState>(initialState);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Profile photo (optional): local preview + ImgBB-hosted URL.
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  // Guards: ignore a stale upload when the user re-picks/removes the photo,
  // and revoke the blob URL when the page unmounts.
  const avatarIdRef = useRef(0);
  const avatarPreviewRef = useRef<string | null>(null);

  useEffect(
    () => () => {
      if (avatarPreviewRef.current) URL.revokeObjectURL(avatarPreviewRef.current);
    },
    []
  );

  const handleAvatarChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow re-selecting the same file
    if (!file) return;

    setAvatarError(null);
    setAvatarUrl(null);
    if (!file.type.startsWith("image/")) {
      setAvatarError("Please choose an image file (JPG, PNG, …).");
      return;
    }
    if (file.size > 32 * 1024 * 1024) {
      setAvatarError("Image must be 32 MB or smaller.");
      return;
    }

    if (avatarPreviewRef.current) URL.revokeObjectURL(avatarPreviewRef.current);
    const preview = URL.createObjectURL(file);
    avatarPreviewRef.current = preview;
    setAvatarPreview(preview);

    // Upload to ImgBB right away so errors surface before submitting.
    const id = ++avatarIdRef.current;
    setAvatarUploading(true);
    uploadToImgbb(file)
      .then((url) => {
        if (id === avatarIdRef.current) setAvatarUrl(url);
      })
      .catch((err) => {
        if (id === avatarIdRef.current) {
          setAvatarError(
            err instanceof Error ? err.message : "Upload failed. Please try again."
          );
        }
      })
      .finally(() => {
        if (id === avatarIdRef.current) setAvatarUploading(false);
      });
  };

  const removeAvatar = () => {
    avatarIdRef.current++; // cancels any in-flight upload result
    if (avatarPreviewRef.current) {
      URL.revokeObjectURL(avatarPreviewRef.current);
      avatarPreviewRef.current = null;
    }
    setAvatarPreview(null);
    setAvatarUrl(null);
    setAvatarUploading(false);
    setAvatarError(null);
  };

  const setField = (field: FieldKey, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFormError(null);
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
    // district and farmName are only required for operators — drop their
    // errors when switching back to the buyer role.
    setErrors((prev) => {
      if (!prev.farmName && !prev.district) return prev;
      const next = { ...prev };
      delete next.farmName;
      delete next.district;
      return next;
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    if (avatarUploading) {
      setFormError("Please wait for your photo to finish uploading.");
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const { data, error } = await authClient.signUp.email({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim(),
        role: form.role,
        // ImgBB URL — omitted when the user skipped the optional photo.
        ...(avatarUrl ? { image: avatarUrl } : {}),
        ...(form.role === "operator"
          ? { district: form.district, farmName: form.farmName.trim() }
          : {}),
      });

      if (error) {
        setFormError(error.message || "Registration failed. Please try again.");
        return;
      }

      // Sign-up creates a session automatically — sign out so the login step
      // of the flow is real, then head to the sign-in page.
      toast.success("Sign up successful! Please log in to continue.");
      try {
        await authClient.signOut();
      } catch (signOutErr) {
        // Non-fatal: the login page still works with an existing session.
        console.error("[KrishiHaat] Sign-out after sign-up failed:", signOutErr);
      }
      console.log("[KrishiHaat] Sign-up successful:", data?.user?.email);
      router.push("/login");
      router.refresh();
    } catch (err) {
      console.error("[KrishiHaat] Sign-up request failed:", err);
      setFormError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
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
          {/* Profile Photo (optional — uploaded to ImgBB) — first field */}
          <div className="space-y-1.5">
            <label htmlFor="avatar" className={labelClass}>
              Profile Photo
            </label>
            <div className="flex items-center gap-3">
              <input
                id="avatar"
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={handleAvatarChange}
              />
              {avatarPreview ? (
                // Local blob preview of the picked file.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarPreview}
                  alt="Profile photo preview"
                  className="h-16 w-16 shrink-0 rounded-full object-cover ring-2 ring-green-100"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-zinc-100"
                >
                  <svg
                    className="h-7 w-7 text-zinc-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.5}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.5 20.25a7.5 7.5 0 1115 0v.75h-15v-.75z"
                    />
                  </svg>
                </span>
              )}
              <div className="flex flex-col items-start gap-1.5">
                <label
                  htmlFor="avatar"
                  className="cursor-pointer rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:border-green-600 hover:text-green-700"
                >
                  {avatarPreview ? "Change photo" : "Choose photo"}
                </label>
                {avatarPreview && (
                  <button
                    type="button"
                    onClick={removeAvatar}
                    className="text-xs text-zinc-500 transition-colors hover:text-red-600"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
            {avatarUploading && (
              <p className="text-xs text-zinc-500">Uploading photo…</p>
            )}
            {!avatarUploading && avatarUrl && (
              <p className="text-xs text-green-700">Photo uploaded ✓</p>
            )}
            {avatarError && (
              <p className="text-xs text-red-600">{avatarError}</p>
            )}
          </div>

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

          {/* Account Type (radio — exactly one choice, no Admin option) */}
          <fieldset className="space-y-1.5">
            <legend className={labelClass}>Account Type</legend>
            <div className="space-y-2 pt-1.5">
              <RoleOption
                value="user"
                title="User"
                description="Browse and buy fresh harvest from local farmers"
                checked={form.role === "user"}
                onSelect={selectRole}
              />
              <RoleOption
                value="operator"
                title="Operator"
                description="List and manage harvest batches for your group"
                checked={form.role === "operator"}
                onSelect={selectRole}
              />
            </div>
          </fieldset>

          {/* District (all 64 districts of Bangladesh) — operator only,
              required in that case */}
          {form.role === "operator" && (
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
          )}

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

          {formError && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className={`${primaryButtonClass} mt-2`}
          >
            {submitting ? "Creating account…" : "Create account"}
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
