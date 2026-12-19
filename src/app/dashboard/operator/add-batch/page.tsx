"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";

import { districtsByDivision } from "@/app/lib/districts";
import { uploadToImgbb } from "@/app/lib/imgbb";
import {
  inputClass,
  labelClass,
  primaryButtonClass,
} from "@/components/formStyles";

type CropCategory =
  | "Fruit"
  | "Vegetable"
  | "Rice & Grain"
  | "Fish"
  | "Honey & Dairy"
  | "Spice";

// Mock active crops — replace with a GET /api/crops fetch later.
const MOCK_CROPS: { name: string; category: CropCategory }[] = [
  { name: "Himsagar Mango", category: "Fruit" },
  { name: "Bombay Lychee", category: "Fruit" },
  { name: "Chinigura Rice", category: "Rice & Grain" },
  { name: "Red Onion", category: "Vegetable" },
  { name: "Catla Fish", category: "Fish" },
  { name: "Sundarbans Honey", category: "Honey & Dairy" },
  { name: "Turmeric", category: "Spice" },
];

/** Mirrors the MongoDB `batches` schema. */
type BatchDocument = {
  title: string;
  cropName: string;
  category: string;
  district: string;
  farmName: string;
  harvestDate: string;
  pricePerKg: number;
  availableKg: number;
  minOrderKg: number;
  deliveryCharge: number;
  image: string;
  description: string;
  status: "open";
  createdAt: Date;
  updatedAt: Date;
};

type BatchForm = {
  title: string;
  cropName: string;
  category: CropCategory | "";
  district: string;
  farmName: string;
  harvestDate: string;
  pricePerKg: string;
  availableKg: string;
  minOrderKg: string;
  deliveryCharge: string;
  image: string;
  description: string;
};

const EMPTY_FORM: BatchForm = {
  title: "",
  cropName: "",
  category: "",
  district: "",
  farmName: "",
  harvestDate: "",
  pricePerKg: "",
  availableKg: "",
  minOrderKg: "10",
  deliveryCharge: "100",
  image: "",
  description: "",
};

const panelClass =
  "rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6";

export default function AddBatchPage() {
  const [form, setForm] = useState<BatchForm>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const uploadIdRef = useRef(0);

  const update = (patch: Partial<BatchForm>) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setError(null);
    setSaved(false);
  };

  const handleCropChange = (cropName: string) => {
    const crop = MOCK_CROPS.find((item) => item.name === cropName);
    update({ cropName, category: crop ? crop.category : "" });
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
    if (!form.title.trim()) return setError("Batch title is required.");
    if (!form.cropName) return setError("Please select a crop.");
    if (!form.district) return setError("District is required.");
    if (!form.farmName.trim()) return setError("Farm name is required.");
    if (!form.harvestDate) return setError("Harvest date is required.");
    if (!form.pricePerKg || Number(form.pricePerKg) <= 0)
      return setError("Price per kg is required.");
    if (!form.availableKg || Number(form.availableKg) <= 0)
      return setError("Total available quantity is required.");
    if (!form.minOrderKg || Number(form.minOrderKg) <= 0)
      return setError("Minimum order is required.");
    if (!form.deliveryCharge || Number(form.deliveryCharge) < 0)
      return setError("Delivery charge is required.");
    if (!form.description.trim()) return setError("Description is required.");

    const now = new Date();
    const newBatch: BatchDocument = {
      title: form.title.trim(),
      cropName: form.cropName,
      category: form.category,
      district: form.district,
      farmName: form.farmName.trim(),
      harvestDate: form.harvestDate,
      pricePerKg: Number(form.pricePerKg),
      availableKg: Number(form.availableKg),
      minOrderKg: Number(form.minOrderKg),
      deliveryCharge: Number(form.deliveryCharge),
      image: form.image,
      description: form.description.trim(),
      status: "open",
      createdAt: now,
      updatedAt: now,
    };

    console.log("New Batch:", newBatch);
    setForm(EMPTY_FORM);
    setError(null);
    setImageError(null);
    setSaved(true);
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
          Add Harvest Batch
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Publish an upcoming harvest batch so buyers can pre-order directly.
        </p>
      </header>

      <form onSubmit={handleSubmit} noValidate className={panelClass}>
        <div className="space-y-4">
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
              Batch logged to console — ready for backend API.
            </p>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="batch-title" className={labelClass}>
                Batch Title
              </label>
              <input
                id="batch-title"
                type="text"
                placeholder='e.g. "Rajshahi Himsagar Mango, Early Harvest"'
                value={form.title}
                onChange={(event) => update({ title: event.target.value })}
                className={inputClass}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="batch-crop" className={labelClass}>
                Crop
              </label>
              <select
                id="batch-crop"
                value={form.cropName}
                onChange={(event) => handleCropChange(event.target.value)}
                className={inputClass}
              >
                <option value="">Select a crop</option>
                {MOCK_CROPS.map((crop) => (
                  <option key={crop.name} value={crop.name}>
                    {crop.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="batch-district" className={labelClass}>
                District
              </label>
              <select
                id="batch-district"
                value={form.district}
                onChange={(event) => update({ district: event.target.value })}
                className={inputClass}
              >
                <option value="">Select district</option>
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
            </div>

            <div className="space-y-1.5">
              <label htmlFor="batch-farm" className={labelClass}>
                Farm Name
              </label>
              <input
                id="batch-farm"
                type="text"
                placeholder='e.g. "Barind Mango Growers"'
                value={form.farmName}
                onChange={(event) => update({ farmName: event.target.value })}
                className={inputClass}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="batch-harvest-date" className={labelClass}>
                Harvest Date
              </label>
              <input
                id="batch-harvest-date"
                type="date"
                value={form.harvestDate}
                onChange={(event) => update({ harvestDate: event.target.value })}
                className={inputClass}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="batch-price" className={labelClass}>
                Price per kg (৳)
              </label>
              <input
                id="batch-price"
                type="number"
                min="0"
                placeholder="e.g. 120"
                value={form.pricePerKg}
                onChange={(event) => update({ pricePerKg: event.target.value })}
                className={inputClass}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="batch-available" className={labelClass}>
                Total Available Quantity (kg)
              </label>
              <input
                id="batch-available"
                type="number"
                min="1"
                placeholder="e.g. 1250"
                value={form.availableKg}
                onChange={(event) => update({ availableKg: event.target.value })}
                className={inputClass}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="batch-min-order" className={labelClass}>
                Minimum Order (kg)
              </label>
              <input
                id="batch-min-order"
                type="number"
                min="1"
                value={form.minOrderKg}
                onChange={(event) => update({ minOrderKg: event.target.value })}
                className={inputClass}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="batch-delivery" className={labelClass}>
                Delivery Charge (৳)
              </label>
              <input
                id="batch-delivery"
                type="number"
                min="0"
                value={form.deliveryCharge}
                onChange={(event) =>
                  update({ deliveryCharge: event.target.value })
                }
                className={inputClass}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <span className={labelClass}>
                Batch Image{" "}
                <span className="font-normal text-zinc-400">(optional)</span>
              </span>
              <div className="rounded-lg border border-dashed border-zinc-300 bg-zinc-50 p-3">
                <div className="flex flex-wrap items-center gap-3">
                  {form.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={form.image}
                      alt="Batch preview"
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

            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="batch-description" className={labelClass}>
                Description
              </label>
              <textarea
                id="batch-description"
                rows={4}
                placeholder="Quality, farming method, dispatch details…"
                value={form.description}
                onChange={(event) =>
                  update({ description: event.target.value })
                }
                className={`${inputClass} resize-none`}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={imageUploading}
            className={primaryButtonClass}
          >
            {imageUploading ? "Uploading image…" : "Add Batch"}
          </button>
        </div>
      </form>
    </div>
  );
}
