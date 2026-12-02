/**
 * The logged-in admin as stored in the "user" cookie. The role's permission
 * list is left out: with every permission it is larger than the 4 KB a
 * cookie can hold, so the browser would drop the cookie and a page reload
 * would lose the session's role. Permissions are loaded from /roles/:id.
 */
export const userCookie = (admin: { role?: Record<string, unknown> | null } & Record<string, unknown>) => {
  const { role, ...rest } = admin ?? {};
  const slimRole = role ? Object.fromEntries(Object.entries(role).filter(([k]) => k !== "permissions")) : role;
  return JSON.stringify({ ...rest, role: slimRole });
};
