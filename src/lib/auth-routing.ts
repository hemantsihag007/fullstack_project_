export function hasAdminAccess(roles: string[] = []) {
  return roles.some((role) => role === "admin" || role === "super_admin");
}

export function getPostLoginRoute(roles: string[] = [], portal: "ops" | "admin" = "ops") {
  // Only redirect to /admin when the user explicitly signed in via the admin portal.
  // Regular login always lands on /dashboard, even for admins (they can switch via the menu).
  if (portal === "admin" && hasAdminAccess(roles)) return "/admin";
  return "/dashboard";
}