// Central type declarations for KrishiHaat.
// Import these from "@/types" instead of re-declaring shapes per page.

// --- Auth -----------------------------------------------------------------

// Roles a user can pick at sign-up. "admin" is never settable: the
// databaseHooks.user.create.before sanitizer in auth.ts forces anything
// else back to "user".
export type Role = "user" | "operator";

// --- Forms ----------------------------------------------------------------

// Per-field validation messages keyed by field name.
export type FieldErrors<K extends string> = Partial<Record<K, string[]>>;

// /login
export type LoginForm = {
  email: string;
  password: string;
};
export type LoginFieldKey = keyof LoginForm;
export type LoginFieldErrors = FieldErrors<LoginFieldKey>;

// /register
export type RegisterForm = {
  name: string;
  email: string;
  password: string;
  phone: string;
  district: string;
  role: Role;
  farmName: string;
};
// Every editable field except the role radio group (it has no inline error).
export type RegisterFieldKey = Exclude<keyof RegisterForm, "role">;
export type RegisterFieldErrors = FieldErrors<RegisterFieldKey>;

// /profile — the session user fields the profile page reads.
export type ProfileUser = {
  id: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
  district?: string | null;
  upazila?: string | null;
  address?: string | null;
};
// The delivery line maps to the user's `address` field in better-auth.
export type ProfileForm = {
  name: string;
  district: string;
  upazila: string;
  deliveryAddress: string;
};

// --- Navbar / account menu ------------------------------------------------

// Minimal user shape for avatar rendering (photo or first-letter fallback).
export type AvatarUser = {
  name?: string | null;
  image?: string | null;
};
// Dropdown identity header: avatar fields + email + role badge.
export type MenuUser = AvatarUser & {
  email?: string | null;
  role?: string | null;
};

// --- ImgBB ----------------------------------------------------------------

// Response body of POST https://api.imgbb.com/1/upload.
export type ImgbbUploadResponse = {
  success?: boolean;
  data?: { url?: string; display_url?: string };
  error?: { message?: string };
};
