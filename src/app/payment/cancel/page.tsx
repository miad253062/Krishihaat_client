"use client";

import { Suspense, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { XCircle } from "lucide-react";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const panelClass =
  "w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-sm";

const primaryLinkClass =
  "inline-flex items-center justify-center rounded-lg bg-green-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700";

const secondaryLinkClass =
  "inline-flex items-center justify-center rounded-lg border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-zinc-700 transition-colors hover:border-green-600 hover:text-green-700";

function CancelContent() {
  const searchParams = useSearchParams();
  const tranId = searchParams.get("tranId");

  // Record the abandoned checkout server-side (idempotent — a second visit
  // just finds the order already marked as failed).
  useEffect(() => {
    if (!tranId) return;

    void fetch(`${API_BASE_URL}/api/v1/payment/cancel`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tranId }),
    }).catch(() => {
      // The card below stays accurate either way; the order simply remains
      // pending until the next visit records it.
    });
  }, [tranId]);

  return (
    <div className={panelClass}>
      <XCircle className="mx-auto h-14 w-14 text-amber-500" />
      <h1 className="mt-4 text-xl font-bold tracking-tight text-zinc-900">
        Payment Cancelled
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-zinc-600">
        Your payment was cancelled and <strong>no stock was deducted</strong>{" "}
        from the batch. You haven&apos;t been charged — you can try again
        whenever you&apos;re ready.
      </p>
      {tranId && (
        <p className="mt-4 text-sm text-zinc-500">
          Transaction ID:{" "}
          <span className="font-medium text-zinc-900">{tranId}</span>
        </p>
      )}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Link href="/batches" className={primaryLinkClass}>
          Back to Harvest Batches
        </Link>
        <Link href="/dashboard/user/orders" className={secondaryLinkClass}>
          My Orders
        </Link>
      </div>
    </div>
  );
}

export default function PaymentCancelPage() {
  return (
    <section className="flex min-h-[60vh] items-center justify-center bg-zinc-50 px-4 py-16">
      <Suspense
        fallback={
          <div className={panelClass}>
            <p className="animate-pulse text-sm text-zinc-500">Loading...</p>
          </div>
        }
      >
        <CancelContent />
      </Suspense>
    </section>
  );
}
