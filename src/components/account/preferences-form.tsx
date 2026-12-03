"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { Board } from "@/db/schema";
import { BOARD_OPTIONS, CLASS_OPTIONS, LANGUAGE_OPTIONS, MODE_OPTIONS } from "@/lib/labels";
import { savePreferences } from "@/lib/user/actions";
import type { Profile } from "@/lib/user/queries";

type Option = { value: string; label: string };

function SelectField({ id, label, value, onChange, options, placeholder }: {
  id: string;
  label: string;
  value: string | undefined;
  onChange: (value: string) => void;
  options: Option[];
  placeholder?: string;
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="h-10 w-full">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

const CLASSES = CLASS_OPTIONS.map((n) => ({ value: String(n), label: `Class ${n}` }));

export function PreferencesForm({ profile }: { profile: Profile }) {
  const [values, setValues] = useState(profile);
  const [pending, start] = useTransition();
  const set = <K extends keyof Profile>(key: K, value: Profile[K]) => setValues((v) => ({ ...v, [key]: value }));

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const result = await savePreferences(values);
      if (result.ok) toast.success("Preferences saved.");
      else toast.error(result.error);
    });
  }

  return (
    <form onSubmit={onSubmit}>
      <FieldGroup>
        <SelectField id="pref-board" label="Board" value={values.board ?? undefined} placeholder="Choose your board" options={BOARD_OPTIONS} onChange={(v) => set("board", v as Board)} />
        <SelectField id="pref-class" label="Class" value={values.classLevel ? String(values.classLevel) : undefined} placeholder="Choose your class" options={CLASSES} onChange={(v) => set("classLevel", Number(v))} />
        <SelectField id="pref-mode" label="Default answer style" value={values.mode} options={MODE_OPTIONS.map((o) => ({ value: o.value, label: `${o.label} (${o.hint})` }))} onChange={(v) => set("mode", v as Profile["mode"])} />
        <SelectField id="pref-language" label="Default language" value={values.language} options={LANGUAGE_OPTIONS} onChange={(v) => set("language", v as Profile["language"])} />
        <Field orientation="horizontal">
          <Switch id="pref-general" checked={values.allowGeneral} onCheckedChange={(checked) => set("allowGeneral", checked)} />
          <FieldLabel htmlFor="pref-general" className="font-normal">
            Give a general answer when it&apos;s not in my book
          </FieldLabel>
        </Field>
        <div>
          <Button type="submit" className="h-9" disabled={pending}>
            Save preferences
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}
