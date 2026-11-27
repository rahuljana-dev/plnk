"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { ExpiryField } from "@/components/links/expiry-field";
import { UtmBuilder } from "@/components/links/utm-builder";
import { submitWithoutReset } from "@/components/submit-without-reset";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Campaign, Link as LinkRow } from "@/lib/database.types";
import type { FormState } from "@/lib/form";
import { createLink, updateLink } from "@/server/actions/links";

/** Creates a link, or edits one when `link` is given. */
export function LinkForm({
  link,
  domain,
  campaigns,
}: {
  link?: LinkRow;
  domain: string;
  campaigns: Pick<Campaign, "id" | "name">[];
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    link ? updateLink.bind(null, link.id) : createLink,
    {},
  );
  const [destination, setDestination] = useState(link?.destination_url ?? "");
  const [campaign, setCampaign] = useState(link?.campaign_id ?? "none");
  const [createQr, setCreateQr] = useState(false);
  const slugError = state.fieldErrors?.slug?.[0];

  return (
    <form
      action={action}
      onSubmit={submitWithoutReset(action)}
      className="grid gap-6"
      noValidate
    >
      <FormMessage state={state} />

      <div className="grid gap-5 rounded-xl border bg-card p-5 sm:p-6">
        <FormField
          label="Destination URL"
          name="destination_url"
          type="url"
          placeholder="https://example.com/my-long-url"
          value={destination}
          onChange={(event) => setDestination(event.target.value)}
          errors={state.fieldErrors?.destination_url}
        />

        <div className="grid gap-4 sm:grid-cols-[1fr_auto_1fr] sm:items-start">
          <div className="grid gap-2">
            <Label htmlFor="domain">Domain</Label>
            <Input id="domain" value={domain} disabled readOnly />
          </div>
          <span aria-hidden className="hidden pt-8 text-xl sm:block">/</span>
          {link ? (
            <div className="grid gap-2">
              <Label htmlFor="slug">Back-half</Label>
              <Input id="slug" value={link.slug} disabled readOnly />
              <p className="text-sm text-muted-foreground">Can&apos;t be changed</p>
            </div>
          ) : (
            <FormField
              label="Back-half (optional)"
              name="slug"
              placeholder="my-link"
              autoCapitalize="none"
              spellCheck={false}
              defaultValue={state.values?.slug}
              errors={slugError ? [slugError] : undefined}
              hint="Leave empty for a random one"
            />
          )}
        </div>

        <FormField
          label="Title (optional)"
          name="title"
          defaultValue={state.values?.title ?? link?.title ?? ""}
          errors={state.fieldErrors?.title}
        />

        <ExpiryField
          defaultValue={state.values?.expires_at ?? link?.expires_at ?? ""}
          errors={state.fieldErrors?.expires_at}
        />

        <div className="grid gap-2">
          <Label htmlFor="campaign">Campaign (optional)</Label>
          <Select name="campaign_id" value={campaign} onValueChange={setCampaign}>
            <SelectTrigger id="campaign" className="w-full bg-card px-3">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" align="start">
              <SelectItem value="none" className="py-2">No campaign</SelectItem>
              {campaigns.map(({ id, name }) => (
                <SelectItem key={id} value={id} className="py-2">{name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <UtmBuilder destination={destination} onChange={setDestination} />

        {!link && (
          <div className="flex items-center gap-2 border-t pt-5">
            <Checkbox
              id="create_qr"
              name="create_qr"
              checked={createQr}
              onCheckedChange={(value) => setCreateQr(value === true)}
            />
            <Label htmlFor="create_qr">Also create a QR Code for this link</Label>
          </div>
        )}
      </div>

      <div className="flex justify-between gap-3">
        <Button asChild variant="ghost">
          <Link href={link ? `/dashboard/links/${link.id}` : "/dashboard/links"}>
            Cancel
          </Link>
        </Button>
        <Button type="submit"  disabled={pending}>
          {pending ? "Saving…" : link ? "Save changes" : "Create your link"}
        </Button>
      </div>
    </form>
  );
}
