import { Alert, AlertDescription } from "@/components/ui/alert";
import type { FormState } from "@/lib/form";

export function FormMessage({ state }: { state: FormState }) {
  if (!state.error && !state.message) return null;

  return (
    <Alert variant={state.error ? "destructive" : "default"} role="status">
      <AlertDescription>{state.error ?? state.message}</AlertDescription>
    </Alert>
  );
}
