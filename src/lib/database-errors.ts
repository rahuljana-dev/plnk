// Turns errors raised by database rules into messages for the user.
const MESSAGES = {
  rate_limit_exceeded: "You're creating links too quickly. Wait a minute and retry.",
  "row-level security": "Your role in this workspace doesn't allow that.",
  too_many_workspaces: "You can own up to 20 workspaces.",
  too_many_webhooks: "A workspace can have up to 10 webhooks.",
};

export function databaseMessage(
  error: { message: string } | null | undefined,
  fallback: string,
) {
  const message = error?.message ?? "";
  const known = Object.entries(MESSAGES).find(([code]) => message.includes(code));
  return known?.[1] ?? fallback;
}
