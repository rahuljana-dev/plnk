/** Where to go after signing in, remembered while the user logs in. */
export const NEXT_COOKIE = "inbit_next";

/** Only invitation links are honoured, so this can't redirect elsewhere. */
export const safeNextPath = (value: string | undefined) =>
  value && /^\/invite\/[A-Za-z0-9]{20,100}$/.test(value) ? value : "/dashboard";
