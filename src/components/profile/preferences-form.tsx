"use client";

import { useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/profile/field";
import { TagInput } from "@/components/profile/tag-input";
import { INDUSTRIES, SIZE_BANDS, STAGES } from "@/lib/constants";
import { preferencesSchema, type PreferencesInput } from "@/lib/validation/profile";
import { savePreferences } from "@/server/actions/profile";
import type { Profile } from "@/lib/types";
import { cn } from "@/lib/utils";

type Output = z.output<typeof preferencesSchema>;

function ChipGroup({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: string; label: string }[];
  value: string[];
  onChange: (v: string[]) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value.includes(o.value);
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((v) => v !== o.value) : [...value, o.value])}
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-3 py-1 text-sm transition-colors",
              on ? "border-primary bg-accent text-accent-foreground" : "bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {on ? <Check className="size-3.5" aria-hidden /> : null}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function PreferencesForm({
  profile,
  submitLabel = "Save",
  complete = false,
  onSaved,
}: {
  profile: Profile;
  submitLabel?: string;
  complete?: boolean;
  onSaved?: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const { control, handleSubmit, reset, getValues } = useForm<PreferencesInput, unknown, Output>({
    resolver: zodResolver(preferencesSchema),
    defaultValues: {
      target_roles: profile.target_roles,
      preferred_industries: profile.preferred_industries as PreferencesInput["preferred_industries"],
      preferred_stages: profile.preferred_stages,
      preferred_locations: profile.preferred_locations,
      preferred_company_sizes: profile.preferred_company_sizes,
    },
  });

  const onSubmit = handleSubmit((values) =>
    startTransition(async () => {
      const res = await savePreferences(values, { complete });
      if (res.ok) {
        toast.success("Preferences saved");
        reset(getValues());
        onSaved?.();
      } else toast.error(res.error);
    }),
  );

  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      <Field label="Roles you're looking for" htmlFor="target_roles">
        <Controller
          control={control}
          name="target_roles"
          render={({ field }) => (
            <TagInput id="target_roles" value={field.value ?? []} onChange={field.onChange} placeholder="e.g. Backend Intern, Product Analyst" max={10} />
          )}
        />
      </Field>
      <Field label="Industries">
        <Controller
          control={control}
          name="preferred_industries"
          render={({ field }) => (
            <ChipGroup label="Industries" options={INDUSTRIES.map((v) => ({ value: v, label: v }))} value={field.value ?? []} onChange={field.onChange} />
          )}
        />
      </Field>
      <Field label="Company stage">
        <Controller
          control={control}
          name="preferred_stages"
          render={({ field }) => <ChipGroup label="Company stage" options={STAGES} value={field.value ?? []} onChange={field.onChange} />}
        />
      </Field>
      <Field label="Company size">
        <Controller
          control={control}
          name="preferred_company_sizes"
          render={({ field }) => (
            <ChipGroup
              label="Company size"
              options={SIZE_BANDS.map((v) => ({ value: v, label: `${v} people` }))}
              value={field.value ?? []}
              onChange={field.onChange}
            />
          )}
        />
      </Field>
      <Field label="Preferred locations" htmlFor="preferred_locations">
        <Controller
          control={control}
          name="preferred_locations"
          render={({ field }) => (
            <TagInput id="preferred_locations" value={field.value ?? []} onChange={field.onChange} placeholder="e.g. Bengaluru, Remote" max={10} />
          )}
        />
      </Field>
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : null} {submitLabel}
        </Button>
      </div>
    </form>
  );
}
