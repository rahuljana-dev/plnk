export const ROLES = ["owner", "admin", "editor", "viewer"] as const;
export type Role = (typeof ROLES)[number];

/** Roles that can be given to someone; ownership isn't transferable. */
export const ASSIGNABLE_ROLES = ["admin", "editor", "viewer"] as const;

export const ROLE_NAMES: Record<Role, string> = {
  owner: "Owner",
  admin: "Admin",
  editor: "Editor",
  viewer: "Viewer",
};

export const canEdit = (role: Role) => role !== "viewer";
export const canManage = (role: Role) => role === "owner" || role === "admin";

/** Remembers which workspace the user is working in. */
export const WORKSPACE_COOKIE = "inbit_ws";
