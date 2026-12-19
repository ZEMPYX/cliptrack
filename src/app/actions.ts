"use server";

import { refresh } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { db } from "@/db";
import * as repo from "@/lib/repo";
import {
  campaignForm,
  campaignStatusInput,
  clipInput,
  clipStatusInput,
  fieldErrors,
  viewsInput,
} from "@/lib/validation";

export interface FormState {
  ok?: boolean;
  errors?: Record<string, string>;
  /** What was typed, sent back on error so the form can refill itself (React resets forms after submit). */
  values?: Record<string, string>;
}

const formValues = (formData: FormData) =>
  Object.fromEntries([...formData.entries()].map(([k, v]) => [k, typeof v === "string" ? v : ""]));

/** Runs a mutation and turns expected failures into messages the form can show. */
async function attempt(fn: () => Promise<unknown>): Promise<FormState> {
  try {
    await fn();
  } catch (err) {
    unstable_rethrow(err);
    if (err instanceof repo.UserError) return { errors: { form: err.message } };
    console.error(err);
    return { errors: { form: "Something went wrong. Please try again." } };
  }
  refresh();
  return { ok: true };
}

export async function createCampaignAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = formValues(formData);
  const parsed = campaignForm.safeParse(values);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };
  let id = 0;
  const result = await attempt(async () => {
    id = (await repo.createCampaign(db, parsed.data)).id;
  });
  if (result.ok) redirect(`/campaigns/${id}`);
  return { ...result, values };
}

export async function createClipAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = formValues(formData);
  const parsed = clipInput.safeParse(values);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };
  const result = await attempt(() => repo.createClip(db, parsed.data));
  return result.ok ? result : { ...result, values };
}

export async function recordViewsAction(clipId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const values = formValues(formData);
  const parsed = viewsInput.safeParse(values);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };
  const result = await attempt(() => repo.recordViews(db, clipId, parsed.data.views));
  return result.ok ? result : { ...result, values };
}

export async function setClipStatusAction(clipId: number, formData: FormData) {
  const status = clipStatusInput.parse(formData.get("status"));
  await repo.setClipStatus(db, clipId, status);
  refresh();
}

export async function setCampaignStatusAction(campaignId: number, formData: FormData) {
  const status = campaignStatusInput.parse(formData.get("status"));
  await repo.setCampaignStatus(db, campaignId, status);
  refresh();
}

export async function deleteClipAction(clipId: number, campaignId: number) {
  await repo.deleteClip(db, clipId);
  redirect(`/campaigns/${campaignId}`);
}
