"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { toast } from "react-toastify";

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

  // key: remount (and re-seed state from the session) if the account changes.
  return <ProfileForm key={user.id} user={user} />;
}

function ProfileForm({ user }: { user: ProfileUser }) {
  // Seeded from the session on mount — no effect needed.
  const [form, setForm] = useState<ProfileForm>(() => ({
    name: user.name ?? "",
    district: user.district ?? "",
    upazila: user.upazila ?? "",
    deliveryAddress: user.address ?? "",
  }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Photo: null = unchanged, "" = remove it, URL = newly uploaded image.
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const photoIdRef = useRef(0);
  const photoPreviewRef = useRef<string | null>(null);

  const setField = (field: keyof ProfileForm, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setError(null);
  };

  const handlePhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow re-selecting the same file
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

    // Upload to ImgBB right away so errors surface before saving.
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
    photoIdRef.current++; // cancels any in-flight upload result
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
        district: form.district,
        upazila: form.upazila.trim(),
        address: form.deliveryAddress.trim(),
      };
      // Only touch the image when the user changed or removed it.
      if (photoUrl !== null) payload.image = photoUrl;

      const { error: updateError } = await authClient.updateUser(payload);
      if (updateError) {
        setError(
          updateError.message || "Could not update profile. Please try again."
        );
        return;
      }

      // Reset photo state — the session now carries the new image, and
      // better-auth broadcasts the session update to useSession (Navbar).
      if (photoPreviewRef.current) {
        URL.revokeObjectURL(photoPreviewRef.current);
        photoPreviewRef.current = null;
      }
      setPhotoPreview(null);
      setPhotoUrl(null);
      toast.success("Profile updated successfully!");
    } catch (err) {
      console.error("[KrishiHaat] Profile update failed:", err);
      setError("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  // Revoke the preview blob URL if the form unmounts mid-preview.
  // Cleanup-only effect — no setState, so it's safe under lint rules.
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
      <div className={cardClass}>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
          Complete your profile
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Keep your details up to date for deliveries.
        </p>

        {/* Profile photo */}
        <div className="mt-6 flex items-center gap-4">
          {displayImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={displayImage}
              alt="Profile photo"
              className="h-16 w-16 shrink-0 rounded-full object-cover ring-2 ring-green-100"
            />
          ) : (
            <span
              aria-hidden="true"
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-green-600 text-xl font-semibold text-white"
            >
              {initial}
            </span>
          )}
          <div className="flex flex-col items-start gap-1.5">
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
                className="text-xs text-zinc-500 transition-colors hover:text-red-600"
              >
                Remove photo
              </button>
            )}
            {photoUploading && (
              <p className="text-xs text-zinc-500">Uploading photo…</p>
            )}
            {!photoUploading && photoUrl && photoUrl !== "" && (
              <p className="text-xs text-green-700">Photo uploaded ✓</p>
            )}
            {photoError && (
              <p className="text-xs text-red-600">{photoError}</p>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              {error}
            </p>
          )}

          {/* Name */}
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

          {/* Email — display only (better-auth rejects email updates) */}
          <div className="space-y-1.5">
            <span className={labelClass}>Email</span>
            <p className="rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-600">
              {user.email}
            </p>
          </div>

          {/* District */}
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

          {/* Upazila */}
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

          {/* Delivery Address */}
          <div className="space-y-1.5">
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

          <button
            type="submit"
            disabled={saving}
            className={`${primaryButtonClass} mt-2`}
          >
            {saving ? "Saving…" : "Save changes"}
          </button>
        </form>
      </div>
    </main>
  );
}
