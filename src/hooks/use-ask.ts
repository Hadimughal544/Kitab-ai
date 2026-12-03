"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";
import { askQuestion, fetchRemaining } from "@/lib/api-client";
import type { AskRequest, AskResponse } from "@/lib/schemas";

export type Message = { id: number; question: string; response: AskResponse | null };
export type AskState = { messages: Message[]; loading: boolean; error: string | null; remaining: number | null };

export type AskAction =
  | { type: "submit"; id: number; question: string }
  | { type: "success"; id: number; response: AskResponse }
  | { type: "failure"; id: number; error: string; remaining?: number }
  | { type: "remaining"; remaining: number };

export const initialAskState: AskState = { messages: [], loading: false, error: null, remaining: null };

export function askReducer(state: AskState, action: AskAction): AskState {
  switch (action.type) {
    case "submit":
      return { ...state, loading: true, error: null, messages: [...state.messages, { id: action.id, question: action.question, response: null }] };
    case "success":
      return {
        ...state,
        loading: false,
        remaining: action.response.remaining,
        messages: state.messages.map((m) => (m.id === action.id ? { ...m, response: action.response } : m)),
      };
    case "failure":
      // Drop the unanswered question so the student can edit and resend it.
      return {
        ...state,
        loading: false,
        error: action.error,
        remaining: action.remaining ?? state.remaining,
        messages: state.messages.filter((m) => m.id !== action.id),
      };
    case "remaining":
      return { ...state, remaining: action.remaining };
  }
}

export type AskOptions = Omit<AskRequest, "question" | "bookId">;

export function useAsk(bookId: number) {
  const [state, dispatch] = useReducer(askReducer, initialAskState);
  const nextId = useRef(1);

  useEffect(() => {
    let active = true;
    fetchRemaining().then((r) => active && r.ok && dispatch({ type: "remaining", remaining: r.data.remaining }));
    return () => {
      active = false;
    };
  }, []);

  /** Resolves true when answered, so the composer knows whether to clear itself. */
  const ask = useCallback(
    async (question: string, options: AskOptions): Promise<boolean> => {
      const id = nextId.current++;
      dispatch({ type: "submit", id, question });
      const result = await askQuestion({ bookId, question, ...options });
      if (result.ok) {
        dispatch({ type: "success", id, response: result.data });
        return true;
      }
      dispatch({ type: "failure", id, error: result.error, remaining: result.remaining });
      return false;
    },
    [bookId],
  );

  return { ...state, ask };
}
