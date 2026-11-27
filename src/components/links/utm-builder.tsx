"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { parseDestination, setUtm, UTM_FIELDS } from "@/lib/utm";

/** Edits the UTM parameters of the destination URL in place. */
export function UtmBuilder({
  destination,
  onChange,
}: {
  destination: string;
  onChange: (destination: string) => void;
}) {
  const url = parseDestination(destination);

  return (
    <fieldset className="grid gap-4 border-t pt-5" disabled={!url}>
      <legend className="sr-only">UTM parameters</legend>
      <div>
        <p className="font-medium">UTM parameters</p>
        <p className="text-sm text-muted-foreground">
          {url
            ? "These are added to the destination URL above"
            : "Enter a destination URL first"}
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {UTM_FIELDS.map(({ key, label, placeholder }) => (
          <div key={key} className="grid gap-2">
            <Label htmlFor={key}>{label}</Label>
            <Input
              id={key}
              className="bg-card"
              placeholder={placeholder}
              maxLength={150}
              value={url?.searchParams.get(key) ?? ""}
              onChange={(event) =>
                onChange(setUtm(destination, key, event.target.value))
              }
              // Enter would submit before the user has finished.
              onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
            />
          </div>
        ))}
      </div>
    </fieldset>
  );
}
