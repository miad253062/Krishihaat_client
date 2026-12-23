export type Role = "user" | "operator";

export type FieldErrors<K extends string> = Partial<Record<K, string[]>>;

export type LoginForm = {
  email: string;
  password: string;
};
export type LoginFieldKey = keyof LoginForm;
export type LoginFieldErrors = FieldErrors<LoginFieldKey>;

export type RegisterForm = {
  name: string;
  email: string;
  password: string;
  phone: string;
  district: string;
  role: Role;
  farmName: string;
};
export type RegisterFieldKey = Exclude<keyof RegisterForm, "role">;
export type RegisterFieldErrors = FieldErrors<RegisterFieldKey>;

export type ProfileUser = {
  id: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
  district?: string | null;
  upazila?: string | null;
  address?: string | null;
  farmName?: string | null;
};
export type ProfileForm = {
  name: string;
  district: string;
  upazila: string;
  deliveryAddress: string;
  farmName: string;
};

export type AvatarUser = {
  name?: string | null;
  image?: string | null;
};
export type MenuUser = AvatarUser & {
  email?: string | null;
  role?: string | null;
};

export type ImgbbUploadResponse = {
  success?: boolean;
  data?: { url?: string; display_url?: string };
  error?: { message?: string };
};
