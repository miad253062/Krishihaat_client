"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { toast } from "react-toastify";
import { Mail } from "lucide-react";

import { authClient, useSession } from "@/app/lib/auth-client";
import { districtsByDivision } from "@/app/lib/districts";
import { uploadToImgbb } from "@/app/lib/imgbb";
import {
  cardClass,
  inputClass,
  labelClass,
  primaryButtonClass,
  secondaryLinkClass,
} from "@/components/formStyles";
import type { ProfileForm, ProfileUser } from "@/types";

const MOCK_PHONE = "01712-345678";

const ROLE_BADGE: Record<string, string> = {
  user: "bg-zinc-100 text-zinc-700",
  operator: "bg-green-100 text-green-700",
  admin: "bg-sky-100 text-sky-700",
};

type SessionProfileUser = ProfileUser & {
  role?: string | null;
  phone?: string | null;
};

type ProfileFormState = ProfileForm & { phone: string };

export default function ProfilePage() {
  const { data: session, isPending } = useSession();
  const user = session?.user;

  if (isPending) {
    return (
      <main className="flex flex-1 items-center justify-center bg-zinc-50 px-4 py-14">
        <div className={cardClass}>
          <p className="text-sm text-zinc-500">Loading…</p>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex flex-1 items-center justify-center bg-zinc-50 px-4 py-14">
        <div className={`${cardClass} text-center`}>
          <p className="text-sm text-zinc-600">
            Please log in to view your profile.
          </p>
          <Link href="/login" className={`${secondaryLinkClass} mt-4 inline-block`}>
            Log in
          </Link>
        </div>
      </main>
    );
  }

  return <ProfileForm key={user.id} user={user} />;
}

function ProfileForm({ user }: { user: SessionProfileUser }) {
  const router = useRouter();
  const [form, setForm] = useState<ProfileFormState>(() => ({
    name: user.name ?? "",
    district: user.district ?? "",
    upazila: user.upazila ?? "",
    deliveryAddress: user.address ?? "",
    farmName: user.farmName ?? "",
    phone: user.phone || MOCK_PHONE,
  }));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const photoIdRef = useRef(0);
  const photoPreviewRef = useRef<string | null>(null);

  const role = user.role?.trim() || "user";
  const roleLabel = role.charAt(0).toUpperCase() + role.slice(1);

  const setField = (field: keyof ProfileFormState, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setError(null);
  };

  const handlePhotoChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setPhotoError(null);
    if (!file.type.startsWith("image/")) {
      setPhotoError("Please choose an image file (JPG, PNG, …).");
      return;
    }
    if (file.size > 32 * 1024 * 1024) {
      setPhotoError("Image must be 32 MB or smaller.");
      return;
    }

    if (photoPreviewRef.current) URL.revokeObjectURL(photoPreviewRef.current);
    const preview = URL.createObjectURL(file);
    photoPreviewRef.current = preview;
    setPhotoPreview(preview);

    const id = ++photoIdRef.current;
    setPhotoUploading(true);
    uploadToImgbb(file)
      .then((url) => {
        if (id === photoIdRef.current) setPhotoUrl(url);
      })
      .catch((err) => {
        if (id === photoIdRef.current) {
          setPhotoError(
            err instanceof Error ? err.message : "Upload failed. Please try again."
          );
        }
      })
      .finally(() => {
        if (id === photoIdRef.current) setPhotoUploading(false);
      });
  };

  const removePhoto = () => {
    photoIdRef.current++;
    if (photoPreviewRef.current) {
      URL.revokeObjectURL(photoPreviewRef.current);
      photoPreviewRef.current = null;
    }
    setPhotoPreview(null);
    setPhotoUrl("");
    setPhotoUploading(false);
    setPhotoError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (saving) return;
    if (!form.name.trim()) {
      setError("Name is required.");
      return;
    }
    if (photoUploading) {
      setError("Please wait for your photo to finish uploading.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const payload: Record<string, string> = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        district: form.district,
        upazila: form.upazila.trim(),
        address: form.deliveryAddress.trim(),
      };
      if (role === "operator") payload.farmName = form.farmName.trim();
      if (photoUrl !== null) payload.image = photoUrl;

      const { error: updateError } = await authClient.updateUser(payload);
      if (updateError) {
        setError(
          updateError.message || "Could not update profile. Please try again."
        );
        return;
      }

      toast.success("Profile updated successfully!");
      // Refresh server-rendered data so the navbar reflects the new profile.
      router.refresh();
    } catch (err) {
      console.error("[KrishiHaat] Profile update failed:", err);
      setError("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  useEffect(
    () => () => {
      if (photoPreviewRef.current) URL.revokeObjectURL(photoPreviewRef.current);
    },
    []
  );

  const displayImage =
    photoPreview ?? (photoUrl === "" ? null : user.image || null);
  const initial = user.name?.trim().charAt(0).toUpperCase() || "?";
  const photoLabel = user.image || photoPreview ? "Change photo" : "Upload photo";

  return (
    <main className="flex flex-1 items-start justify-center bg-zinc-50 px-4 py-10 sm:py-14">
      <div className="w-full max-w-4xl space-y-6">
        <section className="rounded-xl border border-zinc-200 bg-white p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              {displayImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={displayImage}
                  alt="Profile photo"
                  className="h-20 w-20 shrink-0 rounded-full object-cover ring-2 ring-green-100"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-green-600 text-2xl font-semibold text-white"
                >
                  {initial}
                </span>
              )}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="truncate text-xl font-bold tracking-tight text-zinc-900">
                    {user.name || "Your name"}
                  </h1>
                  <span
                    className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      ROLE_BADGE[role] ?? ROLE_BADGE.user
                    }`}
                  >
                    {roleLabel}
                  </span>
                </div>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-zinc-500">
                  <Mail className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden="true" />
                  <span className="truncate">{user.email}</span>
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  id="photo"
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={handlePhotoChange}
                />
                <label
                  htmlFor="photo"
                  className="cursor-pointer rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:border-green-600 hover:text-green-700"
                >
                  {photoLabel}
                </label>
                {displayImage && (
                  <button
                    type="button"
                    onClick={removePhoto}
                    className="rounded-md border border-zinc-200 px-3 py-1.5 text-sm font-medium text-zinc-500 transition-colors hover:border-red-200 hover:text-red-600"
                  >
                    Remove photo
                  </button>
                )}
              </div>
              {(photoUploading || photoError || (photoUrl && photoUrl !== "")) && (
                <div className="text-xs sm:text-right">
                  {photoUploading && (
                    <p className="text-zinc-500">Uploading photo…</p>
                  )}
                  {!photoUploading && photoUrl && photoUrl !== "" && (
                    <p className="text-green-700">Photo uploaded ✓</p>
                  )}
                  {photoError && <p className="text-red-600">{photoError}</p>}
                </div>
              )}
            </div>
          </div>
        </section>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-xl border border-zinc-200 bg-white p-6"
        >
          {error && (
            <p
              role="alert"
              className="mb-5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              {error}
            </p>
          )}

          <div className="space-y-6">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
                Personal Details
              </h2>
              <div className="mt-3 grid grid-cols-1 gap-5 md:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="name" className={labelClass}>
                    Full Name
                  </label>
                  <input
                    id="name"
                    type="text"
                    autoComplete="name"
                    value={form.name}
                    onChange={(event) => setField("name", event.target.value)}
                    className={inputClass}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="phone" className={labelClass}>
                    Phone Number
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="e.g. 01712-345678"
                    value={form.phone}
                    onChange={(event) => setField("phone", event.target.value)}
                    className={inputClass}
                  />
                </div>

                {role === "operator" && (
                  <div className="space-y-1.5 md:col-span-2">
                    <label htmlFor="farmName" className={labelClass}>
                      Farm / Group Name
                    </label>
                    <input
                      id="farmName"
                      type="text"
                      placeholder="e.g. Green Valley Farm"
                      value={form.farmName}
                      onChange={(event) =>
                        setField("farmName", event.target.value)
                      }
                      className={inputClass}
                    />
                  </div>
                )}
              </div>
            </div>

            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
                Delivery Details
              </h2>
              <div className="mt-3 grid grid-cols-1 gap-5 md:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="district" className={labelClass}>
                    District
                  </label>
                  <div className="relative">
                    <select
                      id="district"
                      value={form.district}
                      onChange={(event) => setField("district", event.target.value)}
                      className={`${inputClass} appearance-none pr-10`}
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
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="upazila" className={labelClass}>
                    Upazila
                  </label>
                  <input
                    id="upazila"
                    type="text"
                    placeholder="e.g. Savar"
                    value={form.upazila}
                    onChange={(event) => setField("upazila", event.target.value)}
                    className={inputClass}
                  />
                </div>

                <div className="space-y-1.5 md:col-span-2">
                  <label htmlFor="deliveryAddress" className={labelClass}>
                    Delivery Address
                  </label>
                  <textarea
                    id="deliveryAddress"
                    rows={2}
                    placeholder="House / road / village for delivery"
                    value={form.deliveryAddress}
                    onChange={(event) =>
                      setField("deliveryAddress", event.target.value)
                    }
                    className={`${inputClass} resize-none`}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 flex justify-end border-t border-zinc-100 pt-5">
            <button
              type="submit"
              disabled={saving}
              className={`${primaryButtonClass} sm:w-auto`}
            >
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
