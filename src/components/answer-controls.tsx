"use client";

import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { Preferences } from "@/hooks/use-preferences";
import { LANGUAGE_OPTIONS, MODE_OPTIONS } from "@/lib/labels";

type Props = { value: Preferences; onChange: (patch: Partial<Preferences>) => void };

/** Answer style, language and the general-answer switch. Shown in the desktop sidebar and in the mobile settings sheet. */
export function AnswerControls({ value, onChange }: Props) {
  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <p id="mode-label" className="text-sm font-medium">
          Answer style
        </p>
        <ToggleGroup
          type="single"
          variant="outline"
          spacing={1}
          value={value.mode}
          // Radix reports "" when the active item is clicked again; an answer style is always required.
          onValueChange={(v) => v && onChange({ mode: v as Preferences["mode"] })}
          aria-labelledby="mode-label"
          className="grid w-full grid-cols-3"
        >
          {MODE_OPTIONS.map((o) => (
            <ToggleGroupItem
              key={o.value}
              value={o.value}
              className="h-auto min-h-14 flex-col gap-0 px-1.5 py-2 text-center whitespace-normal data-[state=on]:border-primary data-[state=on]:bg-primary-soft data-[state=on]:text-primary-soft-foreground"
            >
              <span className="text-sm leading-tight font-medium">{o.label}</span>
              <span className="text-xs font-normal text-muted-foreground">{o.hint}</span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      <div className="space-y-2">
        <Label htmlFor="answer-language" className="text-sm font-medium">
          Answer language
        </Label>
        <Select value={value.language} onValueChange={(v) => onChange({ language: v as Preferences["language"] })}>
          <SelectTrigger id="answer-language" className="h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {LANGUAGE_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-start gap-3 rounded-xl border bg-muted/40 p-3">
        <Switch id="general-answer" checked={value.allowGeneral} onCheckedChange={(checked) => onChange({ allowGeneral: checked })} className="mt-0.5" />
        <Label htmlFor="general-answer" className="block text-sm leading-snug font-normal">
          If it&apos;s not in my book, give a general answer
          <span className="mt-0.5 block text-xs text-muted-foreground">General answers are labelled as not from your textbook.</span>
        </Label>
      </div>
    </div>
  );
}
