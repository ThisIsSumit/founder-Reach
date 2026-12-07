"use client";

import { useTransition } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/profile/field";
import { TagInput } from "@/components/profile/tag-input";
import { SourceTag } from "@/components/profile/source-tag";
import { skillsSchema, type SkillsInput } from "@/lib/validation/profile";
import { saveSkills } from "@/server/actions/profile";
import type { Profile } from "@/lib/types";

type Output = z.output<typeof skillsSchema>;

export function SkillsForm({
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
  const form = useForm<SkillsInput, unknown, Output>({
    resolver: zodResolver(skillsSchema),
    defaultValues: {
      skills: profile.skills,
      projects: profile.projects.map((p) => ({ ...p, url: p.url ?? "" })),
      achievements: profile.achievements,
      interests: profile.interests,
    },
  });
  const { register, control, handleSubmit, formState, setValue } = form;
  const errors = formState.errors;
  const projects = useFieldArray({ control, name: "projects" });
  const achievements = useWatch({ control, name: "achievements" }) ?? [];

  const onSubmit = handleSubmit((values) =>
    startTransition(async () => {
      const res = await saveSkills(values, { advance });
      if (res.ok) {
        toast.success("Skills & projects saved");
        form.reset(form.getValues());
        onSaved?.();
      } else toast.error(res.error);
    }),
  );

  return (
    <form onSubmit={onSubmit} className="space-y-8" noValidate>
      <Field label="Skills" htmlFor="skills" tag={<SourceTag source={profile.field_sources.skills} />} hint="Press Enter or comma to add. Only list skills you can talk about in an interview.">
        <Controller
          control={control}
          name="skills"
          render={({ field }) => (
            <TagInput id="skills" value={field.value ?? []} onChange={field.onChange} placeholder="e.g. TypeScript, PostgreSQL, PyTorch" max={60} />
          )}
        />
      </Field>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            Projects <SourceTag source={profile.field_sources.projects} />
          </h3>
          <Button type="button" variant="outline" size="sm" onClick={() => projects.append({ name: "", description: "", tech: [], url: "" })}>
            <Plus /> Add
          </Button>
        </div>
        {projects.fields.length === 0 ? <p className="text-sm text-muted-foreground">No projects added.</p> : null}
        {projects.fields.map((f, i) => (
          <div key={f.id} className="grid gap-3 rounded-lg border bg-card p-3 sm:grid-cols-2">
            <Field label="Name" error={errors.projects?.[i]?.name?.message}>
              <Input {...register(`projects.${i}.name`)} />
            </Field>
            <Field label="Link (optional)" error={errors.projects?.[i]?.url?.message}>
              <Input type="url" placeholder="https://github.com/…" {...register(`projects.${i}.url`)} />
            </Field>
            <Field label="Description" className="space-y-1.5 sm:col-span-2">
              <Textarea rows={2} placeholder="What it does and what you built." {...register(`projects.${i}.description`)} />
            </Field>
            <Field label="Tech used" className="space-y-1.5 sm:col-span-2">
              <Controller
                control={control}
                name={`projects.${i}.tech`}
                render={({ field }) => <TagInput value={field.value ?? []} onChange={field.onChange} placeholder="e.g. Go, Docker" max={20} />}
              />
            </Field>
            <div className="sm:col-span-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => projects.remove(i)}>
                <Trash2 /> Remove project
              </Button>
            </div>
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            Achievements <SourceTag source={profile.field_sources.achievements} />
          </h3>
          <Button type="button" variant="outline" size="sm" onClick={() => setValue("achievements", [...achievements, ""], { shouldDirty: true })}>
            <Plus /> Add
          </Button>
        </div>
        {achievements.length === 0 ? <p className="text-sm text-muted-foreground">Hackathons, awards, publications, ranks…</p> : null}
        {achievements.map((_, i) => (
          <div key={i} className="flex gap-2">
            <Input {...register(`achievements.${i}`)} aria-label={`Achievement ${i + 1}`} aria-invalid={Boolean(errors.achievements?.[i])} />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Remove achievement"
              onClick={() =>
                setValue(
                  "achievements",
                  achievements.filter((__, j) => j !== i),
                  { shouldDirty: true },
                )
              }
            >
              <Trash2 />
            </Button>
          </div>
        ))}
        {errors.achievements ? <p className="text-xs text-destructive">Achievements cannot be empty — remove blank rows.</p> : null}
      </section>

      <Field label="Interests" htmlFor="interests" tag={<SourceTag source={profile.field_sources.interests} />} hint="Topics you genuinely follow. Used to find shared interests with founders.">
        <Controller
          control={control}
          name="interests"
          render={({ field }) => (
            <TagInput id="interests" value={field.value ?? []} onChange={field.onChange} placeholder="e.g. developer tools, climate, Indic NLP" max={30} />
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
