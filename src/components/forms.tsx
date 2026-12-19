"use client";

import { useActionState, useSyncExternalStore } from "react";
import { createCampaignAction, createClipAction, recordViewsAction, type FormState } from "@/app/actions";
import { localIsoDate } from "@/lib/format";
import { FieldError } from "./ui";

const noSubscribe = () => () => {};
/** The viewer's local date. Empty during server render, filled in once the page runs in the browser. */
function useLocalToday() {
  return useSyncExternalStore(noSubscribe, () => localIsoDate(), () => "");
}

function Label({ htmlFor, children, hint }: { htmlFor: string; children: React.ReactNode; hint?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1 block text-sm font-medium">
      {children}
      {hint && <span className="ml-1 font-normal text-ink-2">{hint}</span>}
    </label>
  );
}

/**
 * React resets a form after its action runs. On success that's what we want;
 * on error the action sends back what was typed, and `v` refills the fields.
 * The form's `key` changes with each result so defaultValue is re-applied.
 */
function useRefill(state: FormState) {
  return (name: string, fallback = "") => state.values?.[name] ?? fallback;
}

export function CampaignForm() {
  const [state, action, pending] = useActionState(createCampaignAction, {});
  const e = state.errors ?? {};
  const v = useRefill(state);
  return (
    <form key={JSON.stringify(state.values ?? {})} action={action} className="card grid gap-4 p-5 sm:grid-cols-2">
      <h2 className="font-semibold sm:col-span-2">New campaign</h2>
      <div>
        <Label htmlFor="name">Campaign name</Label>
        <input id="name" name="name" defaultValue={v("name")} className="field" placeholder="Season 3 launch" required />
        <FieldError message={e.name} />
      </div>
      <div>
        <Label htmlFor="creator">Creator or brand</Label>
        <input id="creator" name="creator" defaultValue={v("creator")} className="field" placeholder="Nova Arena" required />
        <FieldError message={e.creator} />
      </div>
      <div>
        <Label htmlFor="rate" hint="per 1,000 views">Rate ($)</Label>
        <input id="rate" name="rate" defaultValue={v("rate")} className="field" inputMode="decimal" placeholder="1.50" required />
        <FieldError message={e.rateCentsPer1k ?? e.rate} />
      </div>
      <div>
        <Label htmlFor="minViews" hint="to qualify">Minimum views</Label>
        <input id="minViews" name="minViews" defaultValue={v("minViews")} className="field" inputMode="numeric" placeholder="10,000" />
        <FieldError message={e.minViews} />
      </div>
      <div>
        <Label htmlFor="maxPayout" hint="optional">Max payout per clip ($)</Label>
        <input id="maxPayout" name="maxPayout" defaultValue={v("maxPayout")} className="field" inputMode="decimal" placeholder="300" />
        <FieldError message={e.maxPayoutCents ?? e.maxPayout} />
      </div>
      <div>
        <Label htmlFor="budget" hint="optional">Campaign budget ($)</Label>
        <input id="budget" name="budget" defaultValue={v("budget")} className="field" inputMode="decimal" placeholder="25,000" />
        <FieldError message={e.budgetCents ?? e.budget} />
      </div>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button className="btn" disabled={pending}>
          {pending ? "Saving…" : "Create campaign"}
        </button>
        <FieldError message={e.form} />
      </div>
    </form>
  );
}

export function ClipForm({ campaignId }: { campaignId: number }) {
  const [state, action, pending] = useActionState(createClipAction, {});
  const e = state.errors ?? {};
  const v = useRefill(state);
  const today = useLocalToday();
  return (
    <form key={JSON.stringify(state.values ?? {}) + today} action={action} className="card grid gap-4 p-5 sm:grid-cols-6">
      <h2 className="font-semibold sm:col-span-6">Log a clip</h2>
      <input type="hidden" name="campaignId" value={campaignId} />
      <div className="sm:col-span-6">
        <Label htmlFor="url">Post link</Label>
        <input id="url" name="url" defaultValue={v("url")} className="field" placeholder="https://www.tiktok.com/@you/video/…" required />
        <FieldError message={e.url} />
      </div>
      <div className="sm:col-span-3">
        <Label htmlFor="title">Title</Label>
        <input id="title" name="title" defaultValue={v("title")} className="field" placeholder="Clutch 1v4 in the final circle" required />
        <FieldError message={e.title} />
      </div>
      <div className="sm:col-span-2">
        <Label htmlFor="postedAt">Posted on</Label>
        <input id="postedAt" name="postedAt" type="date" className="field" defaultValue={v("postedAt", today)} required />
        <FieldError message={e.postedAt} />
      </div>
      <div className="sm:col-span-1">
        <Label htmlFor="views">Views</Label>
        <input id="views" name="views" defaultValue={v("views")} className="field" inputMode="numeric" placeholder="0" />
        <FieldError message={e.views} />
      </div>
      <div className="flex items-center gap-3 sm:col-span-6">
        <button className="btn" disabled={pending}>
          {pending ? "Adding…" : "Add clip"}
        </button>
        {state.ok && <span className="text-sm" style={{ color: "var(--good)" }}>✓ Clip added</span>}
        <FieldError message={e.form} />
      </div>
    </form>
  );
}

export function ViewsForm({ clipId, current }: { clipId: number; current: number }) {
  const [state, action, pending] = useActionState(recordViewsAction.bind(null, clipId), {});
  const e = state.errors ?? {};
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <div>
        <Label htmlFor="views">Current views</Label>
        <input
          key={`${current}-${state.values?.views ?? ""}`}
          id="views"
          name="views"
          className="field w-40"
          inputMode="numeric"
          defaultValue={state.values?.views ?? current}
          required
        />
      </div>
      <button className="btn" disabled={pending}>
        {pending ? "Saving…" : "Update views"}
      </button>
      <FieldError message={e.views ?? e.form} />
    </form>
  );
}
