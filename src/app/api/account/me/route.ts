import { apiError, apiOk } from "@/lib/api/errors";
import { checkAccess } from "@/lib/auth/guard";

export const runtime = "nodejs";

/**
 * Placeholder protected API route demonstrating the auth guard hook and the
 * unified API response envelope. Replace the demo header check with real
 * server-side authentication before using it in production.
 */
export async function GET(request: Request) {
  const access = checkAccess(request);
  if (!access.allowed) {
    return apiError(access.code, access.status);
  }
  return apiOk({ id: access.principal.id, roles: access.principal.roles });
}
