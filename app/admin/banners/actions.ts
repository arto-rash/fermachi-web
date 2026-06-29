"use server";

import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/api";
import type { BannerInput } from "@/lib/api-types";
import {
  adminCreateBanner,
  adminDeleteBanner,
  adminUpdateBanner,
  uploadImage,
} from "@/lib/services";

type Result = { ok: true } | { ok: false; message: string };

function err(e: unknown): { ok: false; message: string } {
  if (e instanceof ApiError) {
    const b = e.body as { message?: string; errors?: Record<string, string[]> } | null;
    const detail = b?.errors && Object.values(b.errors).flat().join(" · ");
    return { ok: false, message: detail || b?.message || e.message };
  }
  return { ok: false, message: (e as Error).message };
}

function revalidate() {
  revalidatePath("/admin/banners");
  revalidatePath("/farmer");
}

export async function createBannerAction(input: BannerInput): Promise<Result> {
  try {
    await adminCreateBanner(input);
    revalidate();
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

export async function updateBannerAction(id: number, input: BannerInput): Promise<Result> {
  try {
    await adminUpdateBanner(id, input);
    revalidate();
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

export async function deleteBannerAction(id: number): Promise<Result> {
  try {
    await adminDeleteBanner(id);
    revalidate();
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

export type UploadResult = { ok: true; url: string } | { ok: false; message: string };

/** Upload a banner image and return its stored URL. */
export async function uploadBannerImageAction(formData: FormData): Promise<UploadResult> {
  try {
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return { ok: false, message: "No file selected." };
    }
    const res = await uploadImage(file);
    return { ok: true, url: res.url };
  } catch (e) {
    return err(e);
  }
}
