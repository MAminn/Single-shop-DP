export type Role = "admin" | "vendor" | "user" | "superadmin" | "viewer";

/** Admin or superadmin: can change things. */
export function isFullAdmin(role: string | null | undefined): boolean {
  return role === "admin" || role === "superadmin";
}

/** A look-but-don't-touch account: sees the dashboard, changes nothing. */
export function isViewer(role: string | null | undefined): boolean {
  return role === "viewer";
}

/** Can open the dashboard and read what's in it. */
export function canViewDashboard(role: string | null | undefined): boolean {
  return isFullAdmin(role) || isViewer(role);
}
