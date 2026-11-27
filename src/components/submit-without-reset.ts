import { startTransition, type FormEvent } from "react";

/**
 * React resets a form after its `action` runs, which also clears shadcn
 * selects and checkboxes. Submitting by hand keeps what the user chose.
 */
export function submitWithoutReset(action: (data: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => action(data));
  };
}
