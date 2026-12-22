"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

/** How many of the latest notices the board shows. */
const NOTICE_COUNT = 10;

/** One notice returned by `GET /api/v1/feedback?limit=10`. */
export interface FeedbackNoticeItem {
  _id: string;
  type: "feedback" | "complaint";
  cropName: string;
  farmName: string;
  userName: string;
  message: string;
  createdAt: string;
}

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

const enterFrom = [
  { x: -40, y: 28 },
  { x: 40, y: 28 },
  { x: 0, y: 44 },
  { x: -28, y: -32 },
  { x: 28, y: -32 },
];

const badgeClass = "rounded-full px-2.5 py-0.5 text-xs font-medium capitalize";

const formatDate = (iso: string) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export default function FeedbackNoticeBoard() {
  const [notices, setNotices] = useState<FeedbackNoticeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // The latest buyer notices, straight from the feedback collection.
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const data = await apiRequest<FeedbackNoticeItem[]>(
          `/api/v1/feedback?limit=${NOTICE_COUNT}`
        );
        if (!cancelled) setNotices(Array.isArray(data) ? data : []);
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : "Failed to load notices."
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
  }, [reloadKey]);

  return (
    <section className="bg-white px-4 py-16 sm:px-6 md:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full bg-green-100 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-green-700">
            Transparency Board
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
            Buyer Feedback &amp; Complaint Notices
          </h2>
          <p className="mt-3 text-base text-zinc-600 sm:text-lg">
            Latest {NOTICE_COUNT} buyer reports on harvest batches and farm
            operators.
          </p>
        </div>

        <div className="mt-12 rounded-3xl border border-zinc-200 bg-zinc-50 p-5 sm:p-8">
          {loading ? (
            <p className="animate-pulse py-10 text-center text-sm text-zinc-500">
              Loading the latest notices…
            </p>
          ) : loadError ? (
            <div className="py-10 text-center">
              <p role="alert" className="text-sm text-red-600">
                {loadError}
              </p>
              <button
                type="button"
                onClick={() => setReloadKey((key) => key + 1)}
                className="mt-4 rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-600 transition-colors hover:border-green-600 hover:text-green-700"
              >
                Retry
              </button>
            </div>
          ) : notices.length === 0 ? (
            <div className="py-10 text-center">
              <h3 className="text-sm font-semibold text-zinc-900">
                No notices yet
              </h3>
              <p className="mx-auto mt-1 max-w-md text-sm text-zinc-500">
                Once buyers share feedback or report a complaint about a
                harvest batch, it will show up here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
              {notices.map((notice, index) => {
                const isComplaint = notice.type === "complaint";
                const offset = enterFrom[index % enterFrom.length];
                const tilt = index % 2 === 0 ? -1 : 1;

                return (
                  <motion.article
                    key={notice._id}
                    initial={{ opacity: 0, ...offset, rotate: tilt }}
                    whileInView={{ opacity: 1, x: 0, y: 0, rotate: tilt }}
                    viewport={{ once: true, amount: 0.1 }}
                    transition={{ type: "spring", stiffness: 120, damping: 16 }}
                    whileHover={{ rotate: 0, y: -4 }}
                    className={`relative rounded-xl border p-4 pt-6 shadow-sm ${
                      isComplaint
                        ? "border-amber-200 bg-amber-50"
                        : "border-green-200 bg-green-50"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute left-1/2 top-2.5 h-2 w-2 -translate-x-1/2 rounded-full ${
                        isComplaint ? "bg-amber-500" : "bg-green-500"
                      }`}
                    />

                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-zinc-900">
                          {notice.cropName}
                        </h3>
                        <p className="mt-0.5 text-xs text-zinc-500">
                          {notice.farmName}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 ${badgeClass} ${
                          isComplaint
                            ? "bg-amber-100 text-amber-700"
                            : "bg-green-100 text-green-700"
                        }`}
                      >
                        {notice.type}
                      </span>
                    </div>

                    <p className="mt-3 text-sm leading-relaxed text-zinc-700">
                      {notice.message}
                    </p>

                    <div className="mt-3 flex items-center justify-between border-t border-black/5 pt-2 text-xs">
                      <span className="font-medium text-zinc-600">
                        {notice.userName}
                      </span>
                      <span className="text-zinc-400">
                        {formatDate(notice.createdAt)}
                      </span>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
