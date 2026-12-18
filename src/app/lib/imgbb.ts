import type { ImgbbUploadResponse } from "@/types";

export async function uploadToImgbb(file: File): Promise<string> {
  const apiKey = process.env.NEXT_PUBLIC_IMGBB_API_KEY;
  if (!apiKey) {
    throw new Error(
      "Image upload is not configured. Set NEXT_PUBLIC_IMGBB_API_KEY in .env."
    );
  }

  const formData = new FormData();
  formData.append("image", file);

  const response = await fetch(
    `https://api.imgbb.com/1/upload?key=${apiKey}`,
    { method: "POST", body: formData }
  );

  const json = (await response.json().catch(() => null)) as
    | ImgbbUploadResponse
    | null;

  if (!response.ok || !json?.success) {
    throw new Error(
      json?.error?.message || "Image upload failed. Please try again."
    );
  }

  const url = json.data?.display_url || json.data?.url;
  if (!url) {
    throw new Error("Image upload failed. Please try again.");
  }
  return url;
}
