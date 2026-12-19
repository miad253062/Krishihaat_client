"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";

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

/** Mirrors the MongoDB `crops` schema (CropDocument). */
type CropDocument = {
  name: string;
  category: CropCategory;
  image: string;
  description: string;
  defaultUnit: CropUnit;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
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

// Mock crops — replace with an API fetch (e.g. GET /api/crops) later.
const MOCK_CROPS: CropDocument[] = [
  {
    name: "Himsagar Mango",
    category: "Fruit",
    image: "",
    description: "Sweet, fragrant mango from the Sundarbans belt.",
    defaultUnit: "kg",
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    name: "Chinigura Rice",
    category: "Rice & Grain",
    image: "",
    description: "Aromatic short-grain winter rice.",
    defaultUnit: "kg",
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    name: "Catla Fish",
    category: "Fish",
    image: "",
    description: "Freshwater carp, sold live or on ice.",
    defaultUnit: "kg",
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    name: "Sundarbans Honey",
    category: "Honey & Dairy",
    image: "",
    description: "Raw honey harvested from mangrove blossoms.",
    defaultUnit: "kg",
    isActive: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

export default function ManageCropsPage() {
  const [crops, setCrops] = useState<CropDocument[]>(MOCK_CROPS);
  const [form, setForm] = useState<CropForm>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const uploadIdRef = useRef(0);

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

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (imageUploading) return;
    if (!form.name.trim()) {
      setError("Crop name is required.");
      return;
    }

    const now = new Date();
    const newCrop: CropDocument = {
      name: form.name.trim(),
      category: form.category,
      image: form.image,
      description: form.description.trim(),
      defaultUnit: form.defaultUnit,
      isActive: form.isActive,
      createdAt: now,
      updatedAt: now,
    };

    console.log("New Crop:", newCrop);
    setCrops((prev) => [newCrop, ...prev]);
    setForm(EMPTY_FORM);
    setError(null);
    setImageError(null);
    setSaved(true);
  };

  const toggleActive = (index: number) => {
    const crop = crops[index];
    console.log("Toggle crop:", crop);
    setCrops((prev) =>
      prev.map((item, i) =>
        i === index
          ? { ...item, isActive: !item.isActive, updatedAt: new Date() }
          : item
      )
    );
  };

  const deleteCrop = (index: number) => {
    console.log("Delete crop:", crops[index]);
    setCrops((prev) => prev.filter((_, i) => i !== index));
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
        {/* Add crop form */}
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
                Crop logged to console — ready for backend API.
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
              disabled={imageUploading}
              className={primaryButtonClass}
            >
              {imageUploading ? "Uploading image…" : "Add Crop"}
            </button>
          </div>
        </form>

        {/* Existing crops — min-w-0 lets the panel shrink so the table scrolls inside it */}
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
                {crops.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-3 py-8 text-center text-sm text-zinc-500"
                    >
                      No crops yet — add one from the form.
                    </td>
                  </tr>
                )}
                {crops.map((crop, index) => (
                  <tr key={`${crop.name}-${index}`}>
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
                          onClick={() => toggleActive(index)}
                          className={actionButtonClass}
                        >
                          {crop.isActive ? "Deactivate" : "Activate"}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteCrop(index)}
                          className={deleteButtonClass}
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
    </div>
  );
}
