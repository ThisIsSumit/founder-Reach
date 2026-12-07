"use client";

import { useTransition } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/profile/field";
import { SourceTag } from "@/components/profile/source-tag";
import { basicsSchema, type BasicsInput } from "@/lib/validation/profile";
import { saveBasics } from "@/server/actions/profile";
import type { Profile } from "@/lib/types";

type Output = z.output<typeof basicsSchema>;

export function BasicsForm({
  profile,
  submitLabel = "Save",
  advance = false,
  onSaved,
}: {
  profile: Profile;
  submitLabel?: string;
  advance?: boolean;
  onSaved?: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const form = useForm<BasicsInput, unknown, Output>({
    resolver: zodResolver(basicsSchema),
    defaultValues: {
      full_name: profile.full_name ?? "",
      headline: profile.headline ?? "",
      location: profile.location ?? "",
      linkedin_url: profile.linkedin_url ?? "",
      github_url: profile.github_url ?? "",
      portfolio_url: profile.portfolio_url ?? "",
      education: profile.education.map((e) => ({ ...e, grade: e.grade ?? "" })),
      experience: profile.experience,
    },
  });
  const { register, control, handleSubmit, formState } = form;
  const errors = formState.errors;
  const education = useFieldArray({ control, name: "education" });
  const experience = useFieldArray({ control, name: "experience" });

  const onSubmit = handleSubmit((values) =>
    startTransition(async () => {
      const res = await saveBasics(values, { advance });
      if (res.ok) {
        toast.success("Profile basics saved");
        form.reset(form.getValues());
        onSaved?.();
      } else toast.error(res.error);
    }),
  );

  return (
    <form onSubmit={onSubmit} className="space-y-8" noValidate>
      <section className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" htmlFor="full_name" error={errors.full_name?.message}>
          <Input id="full_name" autoComplete="name" {...register("full_name")} aria-invalid={Boolean(errors.full_name)} />
        </Field>
        <Field label="Location" htmlFor="location" error={errors.location?.message}>
          <Input id="location" placeholder="e.g. Pune, Maharashtra" {...register("location")} />
        </Field>
        <Field label="Headline" htmlFor="headline" className="space-y-1.5 sm:col-span-2" hint="One line about what you do.">
          <Input id="headline" placeholder="e.g. Final-year CSE student · backend & data" {...register("headline")} />
        </Field>
        <Field label="LinkedIn URL" htmlFor="linkedin_url" error={errors.linkedin_url?.message}>
          <Input id="linkedin_url" type="url" placeholder="https://linkedin.com/in/…" {...register("linkedin_url")} />
        </Field>
        <Field label="GitHub URL" htmlFor="github_url" error={errors.github_url?.message}>
          <Input id="github_url" type="url" placeholder="https://github.com/…" {...register("github_url")} />
        </Field>
        <Field label="Portfolio URL" htmlFor="portfolio_url" error={errors.portfolio_url?.message}>
          <Input id="portfolio_url" type="url" placeholder="https://…" {...register("portfolio_url")} />
        </Field>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            Education <SourceTag source={profile.field_sources.education} />
          </h3>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => education.append({ institution: "", degree: "", field: "", start: "", end: "", grade: "" })}
          >
            <Plus /> Add
          </Button>
        </div>
        {education.fields.length === 0 ? <p className="text-sm text-muted-foreground">No education added.</p> : null}
        {education.fields.map((f, i) => (
          <div key={f.id} className="grid gap-3 rounded-lg border bg-card p-3 sm:grid-cols-6">
            <Field label="Institution" className="space-y-1.5 sm:col-span-3" error={errors.education?.[i]?.institution?.message}>
              <Input {...register(`education.${i}.institution`)} />
            </Field>
            <Field label="Degree" className="space-y-1.5 sm:col-span-1">
              <Input placeholder="B.Tech" {...register(`education.${i}.degree`)} />
            </Field>
            <Field label="Field" className="space-y-1.5 sm:col-span-2">
              <Input placeholder="Computer Science" {...register(`education.${i}.field`)} />
            </Field>
            <Field label="Start" className="space-y-1.5 sm:col-span-2">
              <Input placeholder="2022" {...register(`education.${i}.start`)} />
            </Field>
            <Field label="End" className="space-y-1.5 sm:col-span-2">
              <Input placeholder="2026 (expected)" {...register(`education.${i}.end`)} />
            </Field>
            <Field label="Grade" className="space-y-1.5 sm:col-span-1">
              <Input placeholder="CGPA 8.5" {...register(`education.${i}.grade`)} />
            </Field>
            <div className="flex items-end sm:col-span-1">
              <Button type="button" variant="ghost" size="sm" onClick={() => education.remove(i)}>
                <Trash2 /> Remove
              </Button>
            </div>
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            Experience <SourceTag source={profile.field_sources.experience} />
          </h3>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => experience.append({ company: "", role: "", start: "", end: "", summary: "" })}
          >
            <Plus /> Add
          </Button>
        </div>
        {experience.fields.length === 0 ? (
          <p className="text-sm text-muted-foreground">No experience added. Internships, part-time roles and open-source work all count.</p>
        ) : null}
        {experience.fields.map((f, i) => (
          <div key={f.id} className="grid gap-3 rounded-lg border bg-card p-3 sm:grid-cols-6">
            <Field label="Company" className="space-y-1.5 sm:col-span-3" error={errors.experience?.[i]?.company?.message}>
              <Input {...register(`experience.${i}.company`)} />
            </Field>
            <Field label="Role" className="space-y-1.5 sm:col-span-3" error={errors.experience?.[i]?.role?.message}>
              <Input {...register(`experience.${i}.role`)} />
            </Field>
            <Field label="Start" className="space-y-1.5 sm:col-span-2">
              <Input placeholder="May 2025" {...register(`experience.${i}.start`)} />
            </Field>
            <Field label="End" className="space-y-1.5 sm:col-span-2">
              <Input placeholder="Jul 2025 / Present" {...register(`experience.${i}.end`)} />
            </Field>
            <div className="flex items-end sm:col-span-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => experience.remove(i)}>
                <Trash2 /> Remove
              </Button>
            </div>
            <Field label="What you did" className="space-y-1.5 sm:col-span-6">
              <Textarea rows={3} placeholder="Concrete work and outcomes, in your own words." {...register(`experience.${i}.summary`)} />
            </Field>
          </div>
        ))}
      </section>

      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : null} {submitLabel}
        </Button>
      </div>
    </form>
  );
}
