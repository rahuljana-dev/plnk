"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";

import { FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { PageView } from "@/components/pages/page-view";
import { submitWithoutReset } from "@/components/submit-without-reset";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { Page } from "@/lib/database.types";
import type { FormState } from "@/lib/form";
import { createPage, updatePage } from "@/server/actions/pages";

/** Creates a landing page, or edits one when `page` is given. */
export function PageForm({ page, prefix }: { page?: Page; prefix: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    page ? updatePage.bind(null, page.id) : createPage,
    {},
  );
  const [slug, setSlug] = useState(page?.slug ?? "");
  const [title, setTitle] = useState(page?.title ?? "");
  const [description, setDescription] = useState(page?.description ?? "");
  const [background, setBackground] = useState(page?.background ?? "#fafafa");
  const [accent, setAccent] = useState(page?.accent ?? "#171717");
  const [published, setPublished] = useState(page?.is_published ?? true);
  // Each row keeps an id so React doesn't mix rows up when they move.
  const [buttons, setButtons] = useState(() =>
    (page?.buttons ?? [{ label: "", url: "" }]).map((button, id) => ({ ...button, id })),
  );

  const change = (id: number, values: { label?: string; url?: string }) =>
    setButtons((rows) => rows.map((row) => (row.id === id ? { ...row, ...values } : row)));
  const move = (from: number, to: number) =>
    setButtons((rows) => {
      const next = [...rows];
      next.splice(to, 0, ...next.splice(from, 1));
      return next;
    });
  // Rows left completely empty are dropped.
  const filled = buttons
    .map(({ label, url }) => ({ label, url }))
    .filter(({ label, url }) => label.trim() || url.trim());

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px] lg:items-start">
      <form
        action={action}
        onSubmit={submitWithoutReset(action)}
        className="grid gap-5"
        noValidate
      >
        <FormMessage state={state} />
        <div className="grid gap-5 rounded-xl border bg-card p-5 sm:p-6">
          <FormField
            label="Page address"
            name="slug"
            value={slug}
            onChange={(event) => setSlug(event.target.value)}
            autoCapitalize="none"
            spellCheck={false}
            placeholder="my-page"
            errors={state.fieldErrors?.slug}
            hint={`${prefix}${slug.trim().toLowerCase() || "my-page"}`}
          />
          <FormField
            label="Title"
            name="title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={100}
            errors={state.fieldErrors?.title}
          />
          <div className="grid gap-2">
            <Label htmlFor="description">Description (optional)</Label>
            <Textarea
              id="description"
              name="description"
              className="bg-card"
              maxLength={300}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>

          <fieldset className="grid gap-3 border-t pt-5">
            <legend className="sr-only">Buttons</legend>
            <p className="font-medium">Buttons</p>
            {buttons.map((button, index) => (
              <div key={button.id} className="grid gap-2 rounded-md border p-3">
                <Input
                  aria-label={`Label of button ${index + 1}`}
                  placeholder="Label"
                  className="bg-card"
                  maxLength={80}
                  value={button.label}
                  onChange={(event) => change(button.id, { label: event.target.value })}
                />
                <Input
                  aria-label={`Address of button ${index + 1}`}
                  placeholder="https://example.com"
                  type="url"
                  className="bg-card"
                  value={button.url}
                  onChange={(event) => change(button.id, { url: event.target.value })}
                />
                <div className="flex justify-end gap-1">
                  <Button type="button" variant="ghost" size="icon-sm" disabled={index === 0} onClick={() => move(index, index - 1)}>
                    <ArrowUp />
                    <span className="sr-only">Move button {index + 1} up</span>
                  </Button>
                  <Button type="button" variant="ghost" size="icon-sm" disabled={index === buttons.length - 1} onClick={() => move(index, index + 1)}>
                    <ArrowDown />
                    <span className="sr-only">Move button {index + 1} down</span>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setButtons((rows) => rows.filter((row) => row.id !== button.id))}
                  >
                    <Trash2 />
                    <span className="sr-only">Remove button {index + 1}</span>
                  </Button>
                </div>
              </div>
            ))}
            {state.fieldErrors?.buttons && (
              <p role="alert" className="text-sm text-destructive">
                {state.fieldErrors.buttons[0]}
              </p>
            )}
            <Button
              type="button"
              variant="outline"
              className="w-fit"
              disabled={buttons.length >= 30}
              onClick={() =>
                setButtons((rows) => [
                  ...rows,
                  { label: "", url: "", id: Math.max(-1, ...rows.map((row) => row.id)) + 1 },
                ])
              }
            >
              <Plus /> Add button
            </Button>
            <input type="hidden" name="buttons" value={JSON.stringify(filled)} />
          </fieldset>

          <div className="grid gap-4 border-t pt-5 sm:grid-cols-2">
            {([
              ["background", "Background colour", background, setBackground],
              ["accent", "Button colour", accent, setAccent],
            ] as const).map(([name, label, value, set]) => (
              <div key={name} className="grid gap-2">
                <Label htmlFor={name}>{label}</Label>
                <Input
                  id={name}
                  name={name}
                  type="color"
                  className="h-9 w-full cursor-pointer bg-card p-1"
                  value={value}
                  onChange={(event) => set(event.target.value)}
                />
              </div>
            ))}
          </div>

          <div className="flex items-center gap-3 border-t pt-5">
            <Switch id="is_published" checked={published} onCheckedChange={setPublished} />
            <input type="hidden" name="is_published" value={published ? "yes" : "no"} />
            <Label htmlFor="is_published">Published (anyone with the address can see it)</Label>
          </div>
        </div>

        <div className="flex justify-between gap-3">
          <Button asChild variant="ghost">
            <Link href="/dashboard/pages">Cancel</Link>
          </Button>
          <Button type="submit"  disabled={pending}>
            {pending ? "Saving…" : page ? "Save changes" : "Create page"}
          </Button>
        </div>
      </form>

      <aside aria-label="Preview" className="grid gap-2 lg:sticky lg:top-20">
        <p className="font-medium">Preview</p>
        {/* inert: the preview's buttons shouldn't be clickable or focusable */}
        <div inert className="flex h-[560px] flex-col overflow-hidden rounded-2xl border">
          <PageView
            page={{ title: title || "Your title", description, buttons: filled, background, accent }}
          />
        </div>
      </aside>
    </div>
  );
}
