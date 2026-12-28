/**
 * Lightweight guard placeholder for the starter kit. It does not bind any real
 * account provider: it reads demo request headers so API route templates can
 * demonstrate authentication and role checks. Replace readPrincipal with your
 * own server-side verification before production use.
 */

export interface GuardPrincipal {
  id: string;
  roles: string[];
}

export function readPrincipal(request: Request): GuardPrincipal | null {
  const id = request.headers.get("x-demo-user")?.trim();
  if (!id) return null;
  const roles = (request.headers.get("x-demo-roles") ?? "")
    .split(",")
    .map((role) => role.trim())
    .filter(Boolean);
  return { id, roles };
}

export function hasRole(principal: GuardPrincipal | null, role: string): boolean {
  if (!principal) return false;
  return principal.roles.includes(role) || principal.roles.includes("*");
}

export type AccessResult =
  | { allowed: true; principal: GuardPrincipal }
  | { allowed: false; status: 401 | 403; code: "UNAUTHENTICATED" | "FORBIDDEN" };

export function checkAccess(request: Request, requiredRoles: string[] = []): AccessResult {
  const principal = readPrincipal(request);
  if (!principal) {
    return { allowed: false, status: 401, code: "UNAUTHENTICATED" };
  }
  if (requiredRoles.length > 0 && !requiredRoles.some((role) => hasRole(principal, role))) {
    return { allowed: false, status: 403, code: "FORBIDDEN" };
  }
  return { allowed: true, principal };
}
