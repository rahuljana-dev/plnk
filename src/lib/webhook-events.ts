export const WEBHOOK_EVENTS = [
  "link.created",
  "link.updated",
  "link.deleted",
  "link.clicked",
] as const;

export type WebhookEvent = (typeof WEBHOOK_EVENTS)[number];
