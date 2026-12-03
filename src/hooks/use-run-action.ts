"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/actions";

/** Runs a Server Action, shows a success or error toast, and reports whether it is in flight. */
export function useRunAction() {
  const [pending, start] = useTransition();

  function run(action: () => Promise<ActionResult<unknown>>, successMessage: string, onSuccess?: () => void) {
    start(async () => {
      const result = await action();
      if (result.ok) {
        toast.success(successMessage);
        onSuccess?.();
      } else {
        toast.error(result.error);
      }
    });
  }

  return [pending, run] as const;
}
