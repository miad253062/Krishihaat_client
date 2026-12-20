"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, CheckCircle2 } from "lucide-react";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

/** Order shape returned inside `GET /api/v1/payment/verify` data. */
type VerifiedOrder = {
  tranId: string;
  batchTitle: string;
  quantityKg: number;
  totalAmount: number;
  status: string;
  paymentStatus: string;
};

type VerifyPayload = {
  order: VerifiedOrder;
  paymentStatus: string;
};

type View = "loading" | "paid" | "refund" | "error";

const panelClass =
  "w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-sm";

const primaryLinkClass =
  "inline-flex items-center justify-center rounded-lg bg-green-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700";

const secondaryLinkClass =
  "inline-flex items-center justify-center rounded-lg border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-zinc-700 transition-colors hover:border-green-600 hover:text-green-700";

function SuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const tranId = searchParams.get("tranId");
  const missingParams = sessionId === null || tranId === null;

  const [rawView, setView] = useState<View>("loading");
  const [order, setOrder] = useState<VerifiedOrder | null>(null);

  // Missing params render the error view without touching state in the effect.
  const view: View = missingParams ? "error" : rawView;

  useEffect(() => {
    if (missingParams) return;

    let cancelled = false;

    const verify = async () => {
      setView("loading");
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/v1/payment/verify?session_id=${encodeURIComponent(
            sessionId
          )}&tranId=${encodeURIComponent(tranId)}`
        );
        const body = (await response.json().catch(() => null)) as
          | { success: boolean; message: string; data: VerifyPayload }
          | null;

        if (!response.ok || !body?.success) {
          throw new Error(body?.message || `Request failed (${response.status}).`);
        }
        if (cancelled) return;

        setOrder(body.data.order);
        if (body.data.paymentStatus === "paid") {
          setView("paid");
        } else if (body.data.paymentStatus === "refund_pending") {
          setView("refund");
        } else {
          setView("error");
        }
      } catch {
        if (!cancelled) setView("error");
      }
    };

    void verify();

    return () => {
      cancelled = true;
    };
  }, [sessionId, tranId, missingParams]);

  if (view === "loading") {
    return (
      <div className={panelClass}>
        <p className="animate-pulse text-sm text-zinc-500">
          Verifying your payment...
        </p>
      </div>
    );
  }

  if (view === "paid" && order) {
    return (
      <div className={panelClass}>
        <CheckCircle2 className="mx-auto h-14 w-14 text-green-600" />
        <h1 className="mt-4 text-xl font-bold tracking-tight text-zinc-900">
          Payment Successful!
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Your pre-order has been confirmed.
        </p>

        <dl className="mt-6 space-y-3 rounded-xl border border-zinc-100 bg-zinc-50 p-4 text-left text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-zinc-500">Transaction ID</dt>
            <dd className="font-medium text-zinc-900">{order.tranId}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-zinc-500">Batch</dt>
            <dd className="text-right font-medium text-zinc-900">
              {order.batchTitle}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-zinc-500">Quantity</dt>
            <dd className="font-medium text-zinc-900">{order.quantityKg} kg</dd>
          </div>
          <div className="flex justify-between gap-3 border-t border-zinc-200 pt-3">
            <dt className="font-medium text-zinc-900">Total Paid</dt>
            <dd className="font-bold text-green-700">
              ৳{order.totalAmount.toLocaleString("en-US")}
            </dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link href="/dashboard/user/orders" className={primaryLinkClass}>
            My Orders
          </Link>
          <Link href="/batches" className={secondaryLinkClass}>
            Browse Batches
          </Link>
        </div>
      </div>
    );
  }

  if (view === "refund") {
    return (
      <div className={panelClass}>
        <AlertTriangle className="mx-auto h-14 w-14 text-amber-500" />
        <h1 className="mt-4 text-xl font-bold tracking-tight text-zinc-900">
          Payment Received — Refund Pending
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-zinc-600">
          Your payment was received, but this batch sold out at the same moment.
          Your order is marked <strong>Refund Pending</strong> and the amount
          will be returned to you.
        </p>
        <p className="mt-4 text-sm text-zinc-500">
          Transaction ID:{" "}
          <span className="font-medium text-zinc-900">
            {order?.tranId ?? tranId}
          </span>
        </p>
        <div className="mt-6">
          <Link href="/batches" className={secondaryLinkClass}>
            Back to Harvest Batches
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={panelClass}>
      <AlertTriangle className="mx-auto h-14 w-14 text-red-500" />
      <h1 className="mt-4 text-xl font-bold tracking-tight text-zinc-900">
        We couldn&apos;t verify your payment
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-zinc-600">
        Something went wrong while checking your payment. If you were charged,
        don&apos;t worry — your order is safe and our team will reconcile it.
      </p>
      {tranId && (
        <p className="mt-4 text-sm text-zinc-500">
          Transaction ID:{" "}
          <span className="font-medium text-zinc-900">{tranId}</span>
        </p>
      )}
      <div className="mt-6">
        <Link href="/batches" className={primaryLinkClass}>
          Back to Harvest Batches
        </Link>
      </div>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <section className="flex min-h-[60vh] items-center justify-center bg-zinc-50 px-4 py-16">
      <Suspense
        fallback={
          <div className={panelClass}>
            <p className="animate-pulse text-sm text-zinc-500">
              Verifying your payment...
            </p>
          </div>
        }
      >
        <SuccessContent />
      </Suspense>
    </section>
  );
}
