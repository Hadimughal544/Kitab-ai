"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { z } from "zod";
import { ANSWER_MODES, LANGUAGES } from "@/lib/rag/prompt";
import { savePreferences } from "@/lib/user/actions";

const preferencesSchema = z.object({
  mode: z.enum(ANSWER_MODES).catch("short"),
  language: z.enum(LANGUAGES).catch("english"),
  allowGeneral: z.boolean().catch(false),
});
export type Preferences = z.infer<typeof preferencesSchema>;

const STORAGE_KEY = "kitab:preferences";
export const DEFAULT_PREFERENCES: Preferences = { mode: "short", language: "english", allowGeneral: false };

/** Tolerates missing, corrupt or partly-invalid storage by falling back per field. */
export function parsePreferences(raw: string | null): Preferences {
  try {
    return preferencesSchema.parse(raw ? JSON.parse(raw) : {});
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

/**
 * Signed-in students (`remote` given) keep their options in their profile; guests keep them in this
 * browser. Storage can be blocked, so every localStorage access is guarded.
 */
export function usePreferences(remote: Preferences | null) {
  const [preferences, setPreferences] = useState(remote ?? DEFAULT_PREFERENCES);
  const latest = useRef(preferences);

  useEffect(() => {
    if (remote) return;
    try {
      // Read after mount so the server and first client render match.
      const stored = parsePreferences(localStorage.getItem(STORAGE_KEY));
      latest.current = stored;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPreferences(stored);
    } catch {}
  }, [remote]);

  const update = useCallback(
    (patch: Partial<Preferences>) => {
      const next = { ...latest.current, ...patch };
      latest.current = next;
      setPreferences(next);
      if (remote) {
        void savePreferences(next);
        return;
      }
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {}
    },
    [remote],
  );

  return [preferences, update] as const;
}
