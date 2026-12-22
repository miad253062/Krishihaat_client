"use client";

import { use, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, MapPin, Package, Sprout, User } from "lucide-react";
import { toast } from "react-toastify";

import { useSession } from "@/app/lib/auth-client";
import { districtsByDivision } from "@/app/lib/districts";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
};

/** Calls the backend API and resolves with `data`, or throws the server message. */
async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, init);
  const body = (await response.json().catch(() => null)) as ApiResponse<T> | null;

  if (!response.ok || !body?.success) {
    throw new Error(body?.message || `Request failed (${response.status}).`);
  }

  return body.data;
}

type BatchStatus = "open" | "dispatched" | "delivered" | "cancelled";

/** Batch shape returned by `GET /api/v1/batch/:id`. */
type BatchDetail = {
  _id: string;
  title: string;
  cropName: string;
  category: string;
  image?: string;
  district: string;
  harvestDate: string;
  totalKg: number;
  availableKg: number;
  pricePerKg: number;
  minOrderKg: number;
  deliveryCharge: number;
  status: BatchStatus;
  description: string;
  operatorName: string;
  farmName: string;
};

export default function BatchDetailPage(props: PageProps<"/batches/[id]">) {
  const { id } = use(props.params);

  const { data: session, isPending: sessionPending } = useSession();

  const [batch, setBatch] = useState<BatchDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [harvestPassed, setHarvestPassed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [quantity, setQuantity] = useState(0);
  const [buyerPhone, setBuyerPhone] = useState("");
  const [deliveryDistrict, setDeliveryDistrict] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [placing, setPlacing] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [noticeType, setNoticeType] = useState<"Feedback" | "Complaint">(
    "Feedback"
  );
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submittingNotice, setSubmittingNotice] = useState(false);

  // Which user the buyer fields were already prefilled for (so a re-render or
  // session refresh never clobbers edits the buyer already made).
  const prefilledForRef = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`${API_BASE_URL}/api/v1/batch/${id}`);

        // Invalid id (400) or unknown batch (404) → Next's not-found page.
        if (response.status === 400 || response.status === 404) {
          if (!cancelled) {
            setMissing(true);
            setLoading(false);
          }
          return;
        }

        const body = (await response.json().catch(() => null)) as
          | { success: boolean; message: string; data: BatchDetail }
          | null;

        if (!response.ok || !body?.success) {
          throw new Error(body?.message || `Request failed (${response.status}).`);
        }
        if (!cancelled) {
          // The harvest date counts as passed once its day is over
          // (checked here — render must stay pure).
          const harvestDayEnd = new Date(body.data.harvestDate);
          harvestDayEnd.setHours(23, 59, 59, 999);
          setHarvestPassed(harvestDayEnd.getTime() < Date.now());
          setBatch(body.data);
          // Start at the batch minimum so the stepper/input begin valid.
          setQuantity(body.data.minOrderKg);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load batch."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  // Prefill the buyer's saved delivery details from the BetterAuth profile
  // (`session.user` carries the `phone` / `district` / `address` additional
  // fields). Only fills fields the buyer hasn't touched, and only once per
  // signed-in user, so everything stays editable before submitting.
  useEffect(() => {
    if (sessionPending) return;

    const user = session?.user;
    if (!user || prefilledForRef.current === user.id) return;
    prefilledForRef.current = user.id;

    setBuyerPhone((prev) => prev || user.phone?.trim() || "");
    setDeliveryDistrict((prev) => prev || user.district?.trim() || "");
    setDeliveryAddress((prev) => prev || user.address?.trim() || "");
  }, [session, sessionPending]);

  if (missing) notFound();

  if (loading) {
    return (
      <section className="bg-zinc-50 px-4 py-24 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <Link
            href="/batches"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 transition-colors hover:text-green-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Harvest Batches
          </Link>
          <p className="mt-16 animate-pulse text-center text-sm text-zinc-500">
            Loading batch…
          </p>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="bg-zinc-50 px-4 py-24 sm:px-6">
        <div className="mx-auto flex max-w-md flex-col items-center gap-4 text-center">
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="rounded-md bg-green-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700"
          >
            Try Again
          </button>
        </div>
      </section>
    );
  }

  if (!batch) return null;

  const role = session?.user?.role ?? null;
  const signedIn = session !== null && session !== undefined;
  const isPrivileged = role === "operator" || role === "admin";
  const needsLogin = !sessionPending && !signedIn;

  // ---- Pre-order availability ----------------------------------------
  let blockReason: string | null = null;
  if (batch.status === "cancelled") {
    blockReason = "This batch was cancelled.";
  } else if (batch.status === "dispatched") {
    blockReason = "This batch has been dispatched.";
  } else if (batch.status === "delivered") {
    blockReason = "This batch has been delivered.";
  } else if (batch.availableKg === 0) {
    blockReason = "Sold out — every kilogram has been reserved.";
  } else if (harvestPassed) {
    blockReason = "The harvest date for this batch has passed.";
  }

  const unavailable = blockReason !== null;
  const ctaDisabled = sessionPending || isPrivileged || unavailable;

  // Buyer contact fields only appear when the pre-order button is usable.
  const showBuyerFields =
    !sessionPending && signedIn && !isPrivileged && !unavailable;

  const clamp = (v: number) =>
    Math.min(Math.max(v, batch.minOrderKg), batch.availableKg);
  const qty = unavailable ? 0 : clamp(quantity);
  // Raw value shown in the input — the only reason to complain is a quantity
  // outside [minOrderKg, availableKg] or a non-whole number.
  const quantityError: string | null =
    unavailable ||
    (Number.isInteger(quantity) &&
      quantity >= batch.minOrderKg &&
      quantity <= batch.availableKg)
      ? null
      : `Quantity must be a whole number between ${batch.minOrderKg} kg and ${batch.availableKg} kg.`;
  const subtotal = qty * batch.pricePerKg;
  const delivery = unavailable ? 0 : batch.deliveryCharge;
  const total = subtotal + delivery;
  const buttonLabel =
    batch.status === "dispatched"
      ? "Dispatched"
      : batch.status === "delivered"
        ? "Delivered"
        : batch.status === "cancelled"
          ? "Cancelled"
          : batch.availableKg === 0
            ? "Sold Out"
            : "Pre-Order Now";
  const statusLabel =
    batch.status === "open"
      ? batch.availableKg === 0
        ? "Sold Out"
        : "Open"
      : batch.status === "dispatched"
        ? "Dispatched"
        : batch.status === "delivered"
          ? "Delivered"
          : "Cancelled";
  const statusStyles =
    batch.status === "dispatched"
      ? "bg-amber-100 text-amber-700"
      : batch.status === "delivered"
        ? "bg-green-100 text-green-700"
        : batch.status === "cancelled"
          ? "bg-red-100 text-red-700"
          : batch.availableKg > 0
            ? "bg-green-100 text-green-700"
            : "bg-zinc-100 text-zinc-600";

  const availablePct =
    batch.totalKg > 0
      ? Math.round((batch.availableKg / batch.totalKg) * 100)
      : 0;

  const meta = [
    { icon: MapPin, label: "District", value: batch.district },
    {
      icon: Calendar,
      label: "Harvest Date",
      value: new Date(batch.harvestDate).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
    },
    { icon: Sprout, label: "Farm Name", value: batch.farmName },
    { icon: User, label: "Operator Name", value: batch.operatorName },
    {
      icon: Package,
      label: "Minimum Order",
      value: `${batch.minOrderKg} kg`,
    },
  ];

  const greenButtonClass =
    "mt-6 block w-full rounded-md bg-green-600 px-5 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-green-700";
  const disabledButtonClass =
    "mt-6 block w-full cursor-not-allowed rounded-md bg-zinc-100 px-5 py-3 text-center text-sm font-semibold text-zinc-400";
  const fieldClass =
    "mt-2 w-full rounded-md border border-zinc-300 px-3 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-green-600 focus:outline-none";

  // Signed-in buyer flow: validate, init the order, then hand off to Stripe.
  const handlePreorder = async () => {
    if (placing || !session?.user) return;
    setOrderError(null);

    if (!buyerPhone.trim()) {
      setOrderError("Phone number is required.");
      return;
    }
    if (!deliveryDistrict) {
      setOrderError("Delivery district is required.");
      return;
    }
    if (!deliveryAddress.trim()) {
      setOrderError("Delivery address is required.");
      return;
    }
    if (quantityError) {
      setOrderError(quantityError);
      return;
    }

    setPlacing(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/order/init`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batchId: batch._id,
          quantityKg: quantity,
          buyerName: session.user.name,
          buyerEmail: session.user.email,
          buyerPhone: buyerPhone.trim(),
          deliveryDistrict,
          deliveryAddress: deliveryAddress.trim(),
        }),
      });
      const body = (await response.json().catch(() => null)) as
        | { success: boolean; message: string; data: { gatewayUrl: string } }
        | null;

      if (!response.ok || !body?.success || !body.data.gatewayUrl) {
        throw new Error(body?.message || `Request failed (${response.status}).`);
      }

      // Full page hand-off to the Stripe Checkout hosted page.
      window.location.href = body.data.gatewayUrl;
    } catch (err) {
      setOrderError(
        err instanceof Error ? err.message : "Could not start checkout."
      );
      setPlacing(false);
    }
  };

  // Shares a feedback/complaint notice about this batch with the backend;
  // the batch details are copied onto the notice server-side.
  const handleSubmitNotice = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittingNotice) return;

    if (!message.trim()) {
      toast.error("Please write your notice before submitting.");
      return;
    }
    const user = session?.user;
    if (!user) {
      toast.error("Please log in to submit a notice.");
      return;
    }

    setSubmittingNotice(true);
    try {
      await apiRequest("/api/v1/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batchId: batch._id,
          type: noticeType.toLowerCase(),
          message: message.trim(),
          userId: user.id,
          userName: user.name ?? "",
          userEmail: user.email ?? "",
        }),
      });
      setSubmitted(true);
      setMessage("");
      toast.success("Your notice has been submitted. Thank you!");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to submit your notice."
      );
    } finally {
      setSubmittingNotice(false);
    }
  };

  return (
    <section className="bg-zinc-50 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/batches"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 transition-colors hover:text-green-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Harvest Batches
        </Link>

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div>
            <div className="relative overflow-hidden rounded-2xl">
              {batch.image ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={batch.image}
                    alt={batch.cropName}
                    className="aspect-[16/10] w-full object-cover"
                  />
                </>
              ) : (
                <div className="flex aspect-[16/10] w-full items-center justify-center bg-zinc-100 text-sm text-zinc-400">
                  No image
                </div>
              )}
              <span className="absolute left-4 top-4 rounded-full bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-700">
                {batch.category}
              </span>
              <span
                className={`absolute right-4 top-4 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider ${statusStyles}`}
              >
                {statusLabel}
              </span>
            </div>

            <h1 className="mt-6 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">
              {batch.title}
            </h1>
            <p className="mt-2 text-sm font-semibold uppercase tracking-wider text-green-700">
              {batch.cropName}
            </p>
            <p className="mt-4 text-sm leading-relaxed text-zinc-600">
              {batch.description}
            </p>

            <div className="mt-6 grid grid-cols-1 gap-4 rounded-xl border border-zinc-200 bg-white p-5 sm:grid-cols-2">
              {meta.map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-start gap-3">
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                      {label}
                    </p>
                    <p className="mt-0.5 truncate text-sm font-medium text-zinc-900">
                      {value}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="rounded-2xl border border-zinc-200 bg-white p-6">
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold text-green-700">
                  ৳{batch.pricePerKg}
                  <span className="text-sm font-medium text-zinc-500"> / kg</span>
                </span>
                <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                  {batch.availableKg} kg available
                </span>
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span>
                    {batch.availableKg} kg of {batch.totalKg} kg available
                  </span>
                  <span className="font-medium text-zinc-700">
                    {availablePct}%
                  </span>
                </div>
                <div
                  className="mt-1.5 h-2 overflow-hidden rounded-full bg-zinc-100"
                  role="progressbar"
                  aria-label="Available quantity"
                  aria-valuenow={batch.availableKg}
                  aria-valuemin={0}
                  aria-valuemax={batch.totalKg}
                >
                  <div
                    className="h-full rounded-full bg-green-600 transition-all"
                    style={{ width: `${availablePct}%` }}
                  />
                </div>
              </div>

              <div className="mt-5">
                <label
                  htmlFor="quantity"
                  className="text-sm font-medium text-zinc-700"
                >
                  Quantity (kg)
                </label>
                <div className="mt-2 flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={unavailable}
                    onClick={() => setQuantity((v) => clamp(Math.round(v) - 1))}
                    className="h-10 w-10 shrink-0 rounded-md border border-zinc-300 text-lg leading-none text-zinc-700 transition-colors hover:border-green-600 hover:text-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    −
                  </button>
                  <input
                    id="quantity"
                    type="number"
                    min={batch.minOrderKg}
                    max={batch.availableKg}
                    step={1}
                    value={quantity}
                    disabled={unavailable}
                    onChange={(e) => {
                      setQuantity(e.target.value === "" ? 0 : Number(e.target.value));
                      setOrderError(null);
                    }}
                    className="h-10 w-full rounded-md border border-zinc-300 px-3 text-center text-sm text-zinc-900 focus:border-green-600 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                  />
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={unavailable}
                    onClick={() => setQuantity((v) => clamp(Math.round(v) + 1))}
                    className="h-10 w-10 shrink-0 rounded-md border border-zinc-300 text-lg leading-none text-zinc-700 transition-colors hover:border-green-600 hover:text-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    +
                  </button>
                </div>
                {quantityError ? (
                  <p
                    role="alert"
                    className="mt-1.5 text-xs font-medium text-red-600"
                  >
                    {quantityError}
                  </p>
                ) : (
                  <p className="mt-1.5 text-xs text-zinc-400">
                    Minimum order {batch.minOrderKg} kg — order in 1 kg steps, up
                    to {batch.availableKg} kg
                  </p>
                )}
              </div>

              <div className="mt-5 space-y-2 border-t border-zinc-100 pt-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-zinc-500">Subtotal</span>
                  <span className="font-medium text-zinc-900">
                    ৳{subtotal.toLocaleString("en-US")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Delivery Charge</span>
                  <span className="font-medium text-zinc-900">
                    ৳{delivery.toLocaleString("en-US")}
                  </span>
                </div>
                <div className="flex justify-between border-t border-zinc-100 pt-3 text-base font-bold">
                  <span className="text-zinc-900">Total</span>
                  <span className="text-green-700">
                    ৳{total.toLocaleString("en-US")}
                  </span>
                </div>
              </div>

              {showBuyerFields && (
                <div className="mt-5 space-y-4 border-t border-zinc-100 pt-4">
                  <div>
                    <label
                      htmlFor="buyer-phone"
                      className="text-sm font-medium text-zinc-700"
                    >
                      Phone Number
                    </label>
                    <input
                      id="buyer-phone"
                      type="tel"
                      value={buyerPhone}
                      onChange={(e) => {
                        setBuyerPhone(e.target.value);
                        setOrderError(null);
                      }}
                      placeholder="01XXXXXXXXX"
                      className={fieldClass}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="delivery-district"
                      className="text-sm font-medium text-zinc-700"
                    >
                      Delivery District
                    </label>
                    <select
                      id="delivery-district"
                      value={deliveryDistrict}
                      onChange={(e) => {
                        setDeliveryDistrict(e.target.value);
                        setOrderError(null);
                      }}
                      className={fieldClass}
                    >
                      <option value="">Select a district</option>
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
                  <div>
                    <label
                      htmlFor="delivery-address"
                      className="text-sm font-medium text-zinc-700"
                    >
                      Delivery Address
                    </label>
                    <textarea
                      id="delivery-address"
                      rows={2}
                      value={deliveryAddress}
                      onChange={(e) => {
                        setDeliveryAddress(e.target.value);
                        setOrderError(null);
                      }}
                      placeholder="House, road, area…"
                      className={`${fieldClass} resize-none`}
                    />
                  </div>
                </div>
              )}

              {needsLogin ? (
                <Link
                  href={`/login?callbackUrl=${encodeURIComponent(
                    `/batches/${batch._id}`
                  )}`}
                  className={greenButtonClass}
                >
                  Pre-Order Now
                </Link>
              ) : (
                <button
                  type="button"
                  disabled={ctaDisabled || placing}
                  onClick={() => void handlePreorder()}
                  className={
                    ctaDisabled || placing ? disabledButtonClass : greenButtonClass
                  }
                >
                  {placing ? "Redirecting to payment..." : buttonLabel}
                </button>
              )}

              {isPrivileged && !sessionPending && (
                <p className="mt-3 text-center text-sm text-zinc-500">
                  Only buyers can place orders.
                </p>
              )}
              {!isPrivileged && blockReason && (
                <p className="mt-3 text-center text-sm text-zinc-500">
                  {blockReason}
                </p>
              )}
              {orderError && (
                <p
                  role="alert"
                  className="mt-3 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  {orderError}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="mt-12 rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8">
          <h2 className="text-lg font-bold tracking-tight text-zinc-900">
            Share Feedback or Report a Complaint
          </h2>
          <form
            className="mt-4"
            onSubmit={(e) => {
              e.preventDefault();
              const submit = async () => {
                if (submittingNotice) return;
                if (!message.trim()) {
                  toast.error("Please write your notice before submitting.");
                  return;
                }
                const user = session?.user;
                if (!user) {
                  toast.error("Please log in to submit a notice.");
                  return;
                }

                setSubmittingNotice(true);
                try {
                  await apiRequest("/api/v1/feedback", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      batchId: batch._id,
                      type: noticeType.toLowerCase(),
                      message: message.trim(),
                      userId: user.id,
                      userName: user.name ?? "",
                      userEmail: user.email ?? "",
                    }),
                  });
                  setSubmitted(true);
                  setMessage("");
                  toast.success("Your notice has been submitted. Thank you!");
                } catch (err) {
                  toast.error(
                    err instanceof Error
                      ? err.message
                      : "Failed to submit your notice."
                  );
                } finally {
                  setSubmittingNotice(false);
                }
              };

              void submit();
            }}
          >
            <div className="flex gap-2">
              {(["Feedback", "Complaint"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  aria-pressed={noticeType === type}
                  onClick={() => setNoticeType(type)}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                    noticeType === type
                      ? "bg-green-600 text-white"
                      : "border border-zinc-300 bg-white text-zinc-600 hover:border-green-600 hover:text-green-700"
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>

            <textarea
              rows={4}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setSubmitted(false);
              }}
              placeholder="Write your honest experience with this harvest or farm operator..."
              className="mt-4 w-full rounded-md border border-zinc-300 px-4 py-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-green-600 focus:outline-none"
            />

            <div className="mt-4 flex flex-wrap items-center gap-4">
              <button
                type="submit"
                className="rounded-md bg-green-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700"
              >
                Submit Notice
              </button>
              {submitted && (
                <p className="text-sm text-green-700">
                  Thanks! Your notice UI is ready for backend connection.
                </p>
              )}
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
