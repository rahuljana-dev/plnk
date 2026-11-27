"use client";

import { useEffect, useRef, useState } from "react";

import { FormField } from "@/components/form-field";

/** ISO timestamp to the local value a datetime-local input expects. */
function toLocalInput(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

/** Edits in the visitor's time zone, submits in UTC. */
export function ExpiryField({
  defaultValue = "",
  errors,
}: {
  defaultValue?: string;
  errors?: string[];
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [iso, setIso] = useState(defaultValue);

  useEffect(() => {
    const input = ref.current;
    if (!input) return;
    const local = toLocalInput(iso);
    // Assign value before defaultValue: React only reports a later change if it
    // saw this value being set, otherwise clearing a saved date is ignored.
    if (input.value !== local) input.value = local;
    input.defaultValue = local; // survives the form reset after an action
  }, [iso]);

  return (
    <>
      <input type="hidden" name="expires_at" value={iso} />
      <FormField
        ref={ref}
        label="Expiry date (optional)"
        name="expires_at_local"
        type="datetime-local"
        errors={errors}
        hint="The link stops working after this time"
        onChange={(event) => {
          const date = new Date(event.target.value);
          setIso(Number.isNaN(date.getTime()) ? "" : date.toISOString());
        }}
      />
    </>
  );
}
