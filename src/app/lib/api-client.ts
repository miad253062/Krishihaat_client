import { authClient } from "./auth-client";

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export async function authenticatedFetch(path: string, options: RequestInit = {}) {
  const session = await authClient.getSession();
  const token = session?.data?.session?.token;

  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  // If headers already has content-type, let it be.
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  return fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });
}
