import { z } from "zod";

// The shape of API request bodies. The values are then checked by the same
// rules as the dashboard forms.
const text = z.string().nullish();

export const apiCreateLink = z.strictObject({
  destination_url: z.string(),
  back_half: text,
  title: text,
  expires_at: text,
  campaign_id: text,
});

export const apiUpdateLink = z.strictObject({
  destination_url: z.string().optional(),
  title: text,
  expires_at: text,
  campaign_id: text,
  is_active: z.boolean().optional(),
});
