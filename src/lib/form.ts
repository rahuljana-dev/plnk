import { z } from "zod";

export type FormState = {
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  /** Echoed back so inputs keep their contents after a failed submit. */
  values?: Record<string, string>;
};

export function readForm(formData: FormData, keys: string[]) {
  return Object.fromEntries(
    keys.map((key) => [key, String(formData.get(key) ?? "")]),
  );
}

export function invalid(
  error: z.ZodError,
  values: Record<string, string>,
): FormState {
  return { fieldErrors: z.flattenError(error).fieldErrors, values };
}
