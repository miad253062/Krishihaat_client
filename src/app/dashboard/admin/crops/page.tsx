"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { toast } from "react-toastify";

import { uploadToImgbb } from "@/app/lib/imgbb";
import {
  inputClass,
  labelClass,
  primaryButtonClass,
} from "@/components/formStyles";

const CATEGORIES = [
  "Fruit",
  "Vegetable",
  "Rice & Grain",
  "Fish",
  "Honey & Dairy",
  "Spice",
] as const;

const UNITS = ["kg", "litre", "piece", "dozen", "bunch", "bundle"] as const;

type CropCategory = (typeof CATEGORIES)[number];
type CropUnit = (typeof UNITS)[number];

type CropDocument = {
  _id: string;
  name: string;
  category: CropCategory;
  image?: string;
  description?: string;
  defaultUnit: CropUnit;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

type CropForm = {
  name: string;
  category: CropCategory;
  image: string;
  description: string;
  defaultUnit: CropUnit;
  isActive: boolean;
};

const EMPTY_FORM: CropForm = {
  name: "",
  category: "Fruit",
  image: "",
  description: "",
  defaultUnit: "kg",
  isActive: true,
};

const panelClass =
  "rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6";

const actionButtonClass =
  "rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-600 transition-colors hover:border-green-600 hover:text-green-700";

const deleteButtonClass = `${actionButtonClass} hover:border-red-300 hover:text-red-600`;

// Same-origin: next.config.ts rewrites /api/v1/* to the API server.
const API_BASE_URL = "";

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
};

async function cropRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, init);
  const body = (await response.json().catch(() => null)) as ApiResponse<T> | null;

  if (!response.ok || !body?.success) {
    throw new Error(body?.message || `Request failed (${response.status}).`);
  }

  return body.data;
}

export default function ManageCropsPage() {
  const [crops, setCrops] = useState<CropDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [form, setForm] = useState<CropForm>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [pendingRow, setPendingRow] = useState<{
    id: string;
    action: "toggle" | "delete";
  } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<CropDocument | null>(null);
  const [confirmDeleting, setConfirmDeleting] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const uploadIdRef = useRef(0);

  useEffect(() => {
    let cancelled = false;

    const loadCrops = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const data = await cropRequest<CropDocument[]>("/api/v1/crop");
        if (!cancelled) setCrops(data);
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : "Failed to load crops."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadCrops();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  useEffect(() => {
    if (!confirmDelete) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !confirmDeleting) {
        setConfirmDelete(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmDelete, confirmDeleting]);

  const update = (patch: Partial<CropForm>) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setError(null);
    setSaved(false);
  };

  const handleImageChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setImageError(null);
    setImageUploading(true);
    const id = ++uploadIdRef.current;

    try {
      const url = await uploadToImgbb(file);
      if (id === uploadIdRef.current) update({ image: url });
    } catch (err) {
      if (id === uploadIdRef.current) {
        setImageError(
          err instanceof Error ? err.message : "Image upload failed."
        );
      }
    } finally {
      if (id === uploadIdRef.current) setImageUploading(false);
    }
  };

  const removeImage = () => {
    uploadIdRef.current++;
    update({ image: "" });
    setImageError(null);
    setImageUploading(false);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (imageUploading || submitting) return;
    if (!form.name.trim()) {
      setError("Crop name is required.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await cropRequest<CropDocument>("/api/v1/crop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: form.name.trim(),
          category: form.category,
          image: form.image,
          description: form.description.trim(),
          defaultUnit: form.defaultUnit,
          isActive: form.isActive,
        }),
      });

      setCrops((prev) => [created, ...prev]);
      setForm(EMPTY_FORM);
      setError(null);
      setImageError(null);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add crop.");
    } finally {
      setSubmitting(false);
    }
  };

  const toggleActive = async (crop: CropDocument) => {
    setPendingRow({ id: crop._id, action: "toggle" });
    try {
      const updated = await cropRequest<CropDocument>(
        `/api/v1/crop/${crop._id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ isActive: !crop.isActive }),
        }
      );
      setCrops((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
      toast.success(
        updated.isActive
          ? `${updated.name} activated.`
          : `${updated.name} deactivated.`
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update crop status."
      );
    } finally {
      setPendingRow(null);
    }
  };

  const deleteCrop = async (crop: CropDocument) => {
    setPendingRow({ id: crop._id, action: "delete" });
    setConfirmDeleting(true);
    try {
      await cropRequest<null>(`/api/v1/crop/${crop._id}`, {
        method: "DELETE",
        credentials: "include",
      });
      setCrops((prev) => prev.filter((item) => item._id !== crop._id));
      setConfirmDelete(null);
      toast.success(`${crop.name} deleted.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete crop.");
    } finally {
      setPendingRow(null);
      setConfirmDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
          Manage Crops
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Add and manage master crop data used by operators when creating
          harvest batches.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          noValidate
          className={`${panelClass} xl:col-span-5`}
        >
          <h2 className="text-base font-semibold text-zinc-900">Add Crop</h2>

          <div className="mt-4 space-y-4">
            {error && (
              <p
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
              >
                {error}
              </p>
            )}
            {saved && (
              <p className="rounded-lg border border-green-200 bg-green-50 px-3.5 py-2.5 text-sm text-green-700">
                Crop added successfully.
              </p>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="crop-name" className={labelClass}>
                  Crop Name
                </label>
                <input
                  id="crop-name"
                  type="text"
                  placeholder='e.g. "Himsagar Mango"'
                  value={form.name}
                  onChange={(event) => update({ name: event.target.value })}
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="crop-category" className={labelClass}>
                  Category
                </label>
                <select
                  id="crop-category"
                  value={form.category}
                  onChange={(event) =>
                    update({ category: event.target.value as CropCategory })
                  }
                  className={inputClass}
                >
                  {CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className={labelClass}>
                Default Image{" "}
                <span className="font-normal text-zinc-400">(optional)</span>
              </span>
              <div className="rounded-lg border border-dashed border-zinc-300 bg-zinc-50 p-3">
                <div className="flex flex-wrap items-center gap-3">
                  {form.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={form.image}
                      alt="Crop preview"
                      className="h-14 w-14 shrink-0 rounded-md object-cover ring-1 ring-zinc-200"
                    />
                  )}
                  <label className="cursor-pointer rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-green-600 hover:text-green-700">
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      disabled={imageUploading}
                      onChange={handleImageChange}
                    />
                    {form.image ? "Change" : "Upload image"}
                  </label>
                  {form.image && (
                    <button
                      type="button"
                      onClick={removeImage}
                      className="text-xs font-medium text-zinc-500 transition-colors hover:text-red-600"
                    >
                      Remove
                    </button>
                  )}
                  {!form.image && (
                    <p className="text-xs text-zinc-500">
                      PNG or JPG — uploaded to ImgBB.
                    </p>
                  )}
                </div>
                {imageUploading && (
                  <p className="mt-2 animate-pulse text-xs text-zinc-500">
                    Uploading image…
                  </p>
                )}
              </div>
              {imageError && (
                <p role="alert" className="text-xs text-red-600">
                  {imageError}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="crop-description" className={labelClass}>
                Description{" "}
                <span className="font-normal text-zinc-400">(optional)</span>
              </label>
              <textarea
                id="crop-description"
                rows={3}
                placeholder="Short description shown on batch pages"
                value={form.description}
                onChange={(event) => update({ description: event.target.value })}
                className={`${inputClass} resize-none`}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="crop-unit" className={labelClass}>
                  Default Unit
                </label>
                <select
                  id="crop-unit"
                  value={form.defaultUnit}
                  onChange={(event) =>
                    update({ defaultUnit: event.target.value as CropUnit })
                  }
                  className={inputClass}
                >
                  {UNITS.map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <span className={labelClass}>Active Status</span>
                <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 transition-colors hover:border-green-600">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(event) =>
                      update({ isActive: event.target.checked })
                    }
                    className="h-4 w-4 rounded border-zinc-300 accent-green-600"
                  />
                  <span className="text-sm text-zinc-700">Active</span>
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={imageUploading || submitting}
              className={primaryButtonClass}
            >
              {submitting
                ? "Adding crop…"
                : imageUploading
                  ? "Uploading image…"
                  : "Add Crop"}
            </button>
          </div>
        </form>

        <section className={`${panelClass} min-w-0 xl:col-span-7`}>
          <h2 className="text-base font-semibold text-zinc-900">
            Existing Crops{" "}
            <span className="font-normal text-zinc-500">({crops.length})</span>
          </h2>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
                <tr>
                  <th className="px-3 py-3 font-medium">Image</th>
                  <th className="px-3 py-3 font-medium">Name</th>
                  <th className="px-3 py-3 font-medium">Category</th>
                  <th className="px-3 py-3 font-medium">Unit</th>
                  <th className="px-3 py-3 font-medium">Status</th>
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
                      Loading crops…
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

                {!loading && !loadError && crops.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-3 py-8 text-center text-sm text-zinc-500"
                    >
                      No crops yet — add one from the form.
                    </td>
                  </tr>
                )}
                {!loading &&
                  !loadError &&
                  crops.map((crop) => (
                  <tr key={crop._id}>
                    <td className="px-3 py-3">
                      {crop.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={crop.image}
                          alt={crop.name}
                          className="h-10 w-10 rounded-md object-cover ring-1 ring-zinc-100"
                        />
                      ) : (
                        <span className="flex h-10 w-10 items-center justify-center rounded-md bg-green-50 text-sm font-semibold text-green-700">
                          {crop.name.charAt(0).toUpperCase()}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-medium text-zinc-900">{crop.name}</p>
                      {crop.description && (
                        <p className="mt-0.5 max-w-[16rem] truncate text-xs text-zinc-500">
                          {crop.description}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <span className="inline-block whitespace-nowrap rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-700">
                        {crop.category}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-zinc-600">
                      {crop.defaultUnit}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          crop.isActive
                            ? "bg-green-50 text-green-700"
                            : "bg-zinc-100 text-zinc-500"
                        }`}
                      >
                        {crop.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => void toggleActive(crop)}
                          disabled={pendingRow?.id === crop._id}
                          className={`${actionButtonClass} disabled:cursor-not-allowed disabled:opacity-50`}
                        >
                          {crop.isActive ? "Deactivate" : "Activate"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(crop)}
                          disabled={pendingRow?.id === crop._id}
                          className={`${deleteButtonClass} disabled:cursor-not-allowed disabled:opacity-50`}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !confirmDeleting) {
              setConfirmDelete(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-crop-heading"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
          >
            <h2
              id="delete-crop-heading"
              className="text-lg font-bold text-zinc-900"
            >
              Delete this crop?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600">
              <span className="font-medium text-zinc-900">
                {confirmDelete.name}
              </span>{" "}
              will be permanently removed from the crop master list. Batches
              already using it are not affected, but it can no longer be picked
              for new batches. This cannot be undone.
            </p>

            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                disabled={confirmDeleting}
                className="rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:opacity-50"
              >
                Keep Crop
              </button>
              <button
                type="button"
                onClick={() => void deleteCrop(confirmDelete)}
                disabled={confirmDeleting}
                className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {confirmDeleting ? "Deleting…" : "Delete Crop"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
