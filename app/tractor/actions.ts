"use server";

import { revalidatePath } from "next/cache";
import { actionError, type ActionResult } from "@/lib/action-result";
import {
  acceptJobOffer,
  agreeJobDates,
  createTractorJob,
  inviteOperator,
  respondToInvite,
  withdrawAsOperator,
  proposeJobDates,
  saveOperatorProfile,
  takeJob,
  sendJobOffer,
  submitOwnerProfile,
  updateJobOffer,
  uploadDocument,
  updateProfile,
  withdrawJobOffer,
  type JobOfferBody,
  type OperatorProfileBody,
  type OwnerProfileBody,
  type TractorJobBody,
} from "@/lib/services";
import { roleFlags, type Role } from "@/lib/role";
import { ApiError } from "@/lib/api";

/** Switch one account type on or off (Profile → Hesab növləri). */
export async function setAccountTypeAction(
  flag: "is_farmer" | "is_seller" | "is_tractor_owner" | "is_operator",
  on: boolean,
): Promise<ActionResult & { ownerStatus?: string; operatorStatus?: string }> {
  try {
    const user = await updateProfile({ [flag]: on });
    revalidatePath("/profile");
    return { ok: true, ownerStatus: user.owner_status, operatorStatus: user.operator_status };
  } catch (e) {
    return actionError(e);
  }
}

/** Make `role` the account's only role (Profil → Rolum); see lib/role.ts. */
export async function setRoleAction(role: Role): Promise<ActionResult & { ownerStatus?: string; operatorStatus?: string }> {
  try {
    const user = await updateProfile(roleFlags(role));
    revalidatePath("/", "layout");
    return { ok: true, ownerStatus: user.owner_status, operatorStatus: user.operator_status };
  } catch (e) {
    return actionError(e);
  }
}

/** Upload an ID card or licence privately; returns the path the forms send. */
export async function uploadDocumentAction(formData: FormData): Promise<ActionResult & { path?: string }> {
  try {
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) return { ok: false, message: "No file selected." };
    const r = await uploadDocument(file);
    return { ok: true, path: r.path };
  } catch (e) {
    return actionError(e);
  }
}

/** Send the owner's identity (and licence, if they drive) for review. */
export async function submitOwnerAction(body: OwnerProfileBody): Promise<ActionResult> {
  try {
    await submitOwnerProfile(body);
    revalidatePath("/profile");
    revalidatePath("/tractor/owner");
    return { ok: true };
  } catch (e) {
    return actionError(e);
  }
}

/** Save the operator profile and apply for review. */
export async function saveOperatorAction(body: OperatorProfileBody): Promise<ActionResult> {
  try {
    await saveOperatorProfile(body);
    revalidatePath("/profile");
    revalidatePath("/tractor/operator");
    return { ok: true };
  } catch (e) {
    return actionError(e);
  }
}

// ---- Tractor jobs ----

/** The farmer posts a job; owners nearby are told. */
export async function createJobAction(body: TractorJobBody): Promise<ActionResult & { id?: number }> {
  try {
    const job = await createTractorJob(body);
    revalidatePath("/bookings");
    return { ok: true, id: job.id };
  } catch (e) {
    return actionError(e);
  }
}

/** Send a new offer, or change my pending one. */
export async function saveOfferAction(jobId: number, body: JobOfferBody, offerId?: number): Promise<ActionResult> {
  try {
    if (offerId) await updateJobOffer(offerId, body);
    else await sendJobOffer(jobId, body);
    revalidatePath("/tractor/jobs");
    revalidatePath(`/bookings/${jobId}`);
    return { ok: true };
  } catch (e) {
    return actionError(e);
  }
}

export async function withdrawOfferAction(jobId: number, offerId: number): Promise<ActionResult> {
  try {
    await withdrawJobOffer(offerId);
    revalidatePath("/tractor/jobs");
    revalidatePath(`/bookings/${jobId}`);
    return { ok: true };
  } catch (e) {
    return actionError(e);
  }
}

/**
 * Take an open job (first come, first served). The message is the server's
 * own: "someone else took it" (409), or why my tractor can't.
 */
export async function takeJobAction(jobId: number): Promise<ActionResult> {
  try {
    await takeJob(jobId);
    revalidatePath("/tractor/jobs");
    revalidatePath(`/bookings/${jobId}`);
    revalidatePath("/");
    return { ok: true };
  } catch (e) {
    revalidatePath("/tractor/jobs");
    if (e instanceof ApiError) {
      const b = e.body as { message?: string; errors?: Record<string, string[]> } | null;
      return { ok: false, message: b?.errors?.equipment_id?.[0] ?? b?.message ?? e.message };
    }
    return actionError(e);
  }
}

/** The farmer picks one offer; the rest are declined. */
export async function acceptOfferAction(jobId: number, offerId: number): Promise<ActionResult> {
  try {
    await acceptJobOffer(offerId);
    revalidatePath(`/bookings/${jobId}`);
    revalidatePath("/bookings");
    return { ok: true };
  } catch (e) {
    return actionError(e);
  }
}

export async function proposeDatesAction(jobId: number, start: string, end: string): Promise<ActionResult> {
  try {
    await proposeJobDates(jobId, start, end);
    revalidatePath(`/bookings/${jobId}`);
    return { ok: true };
  } catch (e) {
    return actionError(e);
  }
}

export async function agreeDatesAction(jobId: number): Promise<ActionResult> {
  try {
    await agreeJobDates(jobId);
    revalidatePath(`/bookings/${jobId}`);
    return { ok: true };
  } catch (e) {
    return actionError(e);
  }
}

// ---- Operator hire ----

export async function inviteOperatorAction(jobId: number, operatorId: number, rate: number | null): Promise<ActionResult> {
  try {
    await inviteOperator(jobId, operatorId, rate);
    revalidatePath(`/bookings/${jobId}`);
    return { ok: true };
  } catch (e) {
    return actionError(e);
  }
}

/** The operator accepts or declines; the owner cancels. */
export async function respondInviteAction(jobId: number, inviteId: number, action: "accept" | "decline" | "cancel"): Promise<ActionResult> {
  try {
    await respondToInvite(inviteId, action);
    revalidatePath("/tractor/invites");
    revalidatePath(`/bookings/${jobId}`);
    revalidatePath("/bookings");
    return { ok: true };
  } catch (e) {
    return actionError(e);
  }
}

export async function withdrawOperatorAction(jobId: number): Promise<ActionResult> {
  try {
    await withdrawAsOperator(jobId);
    revalidatePath("/bookings");
    return { ok: true };
  } catch (e) {
    return actionError(e);
  }
}
