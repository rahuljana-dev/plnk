import { z } from "zod";

import { APP_URL } from "@/lib/env";
import { ASSIGNABLE_ROLES } from "@/lib/roles";
import { RESERVED_SLUGS, SLUG_PATTERN } from "@/lib/slug";
import { WEBHOOK_EVENTS } from "@/lib/webhook-events";

/** Adds https:// when the user types a bare domain. */
export function normalizeUrl(input: string) {
  const value = input.trim();
  if (!value) return value;
  return /^[a-z][a-z0-9+.-]*:(?!\d)/i.test(value) ? value : `https://${value}`;
}

const destination = z
  .string()
  .transform(normalizeUrl)
  .superRefine((value, ctx) => {
    const fail = (message: string) =>
      ctx.addIssue({ code: "custom", message });

    if (!value) return fail("Enter a destination URL.");
    if (value.length > 2048) return fail("This URL is too long.");

    let url: URL;
    try {
      url = new URL(value);
    } catch {
      return fail("Enter a valid URL.");
    }
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return fail("Only http and https links are supported.");
    }
    if (!url.hostname.includes(".") && url.hostname !== "localhost") {
      return fail("Enter a valid URL.");
    }
    if (url.host === new URL(APP_URL).host) {
      return fail("You can't shorten a link to this app.");
    }
  });

const title = z
  .string()
  .trim()
  .max(200, "Keep the title under 200 characters.")
  .transform((value) => value || null);

const expiresAt = z
  .string()
  .transform((value, ctx) => {
    if (!value) return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      ctx.addIssue({ code: "custom", message: "Enter a valid date." });
      return z.NEVER;
    }
    return date.toISOString();
  });

const customSlug = z
  .string()
  .trim()
  .refine(
    (value) => !value || SLUG_PATTERN.test(value),
    "Use 3–50 letters, numbers, hyphens or underscores.",
  )
  .refine(
    (value) => !RESERVED_SLUGS.has(value.toLowerCase()),
    "That back-half is reserved.",
  );

const campaignId = z
  .union([z.guid(), z.literal(""), z.literal("none")])
  .transform((value) => (value === "none" ? null : value || null));

export const campaignSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a name.")
    .max(100, "Keep the name under 100 characters."),
});

export const createLinkSchema = z.object({
  campaign_id: campaignId,
  destination_url: destination,
  title,
  slug: customSlug,
  expires_at: expiresAt,
});

export const updateLinkSchema = z.object({
  campaign_id: campaignId,
  destination_url: destination,
  title,
  expires_at: expiresAt,
});

export const signInSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export const signUpSchema = z.object({
  full_name: z.string().trim().min(1, "Enter your name.").max(100),
  email: z.email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Use at least 8 characters.")
    .max(72, "Use at most 72 characters."),
});

export const profileSchema = z.object({
  full_name: z.string().trim().min(1, "Enter your name.").max(100),
});

export const workspaceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a name.")
    .max(60, "Keep the name under 60 characters."),
});

export const inviteSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Enter a valid email address.")),
  role: z.enum(ASSIGNABLE_ROLES),
});

const colour = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Choose a colour.");

export const pageSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_-]{3,50}$/, "Use 3–50 letters, numbers, hyphens or underscores."),
  title: z
    .string()
    .trim()
    .min(1, "Enter a title.")
    .max(100, "Keep the title under 100 characters."),
  description: z
    .string()
    .trim()
    .max(300, "Keep the description under 300 characters.")
    .transform((value) => value || null),
  buttons: z
    .array(
      z.object({
        label: z
          .string()
          .trim()
          .min(1, "Give every button a label.")
          .max(80, "Keep button labels under 80 characters."),
        // Pages may link anywhere on the web, this app included.
        url: z
          .string()
          .transform(normalizeUrl)
          .pipe(
            z.url({ protocol: /^https?$/, error: "Enter a valid web address for every button." })
              .max(2048, "A button address is too long."),
          ),
      }),
    )
    .max(30, "A page can have up to 30 buttons."),
  background: colour,
  accent: colour,
  is_published: z.boolean(),
});

export const webhookSchema = z.object({
  url: z
    .string()
    .trim()
    .pipe(
      z.url({ protocol: /^https?$/, error: "Enter a full http or https address." })
        .max(2048, "This URL is too long."),
    ),
  events: z.array(z.enum(WEBHOOK_EVENTS)).min(1, "Choose at least one event."),
});

export const apiKeySchema = workspaceSchema;
