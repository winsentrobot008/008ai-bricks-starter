import { NextResponse } from "next/server";

/**
 * Unified API response envelope template:
 *   success -> { ok: true, data }
 *   error   -> { ok: false, error: { code, message } }
 * Existing payment routes keep their legacy { error: "CODE" } shape that the
 * pricing panel expects; use these helpers for new routes.
 */

export interface ApiErrorBody {
  ok: false;
  error: {
    code: string;
    message: string;
  };
}

export interface ApiSuccessBody<T> {
  ok: true;
  data: T;
}

export function apiError(code: string, status: number, message: string = code): NextResponse {
  const body: ApiErrorBody = { ok: false, error: { code, message } };
  return NextResponse.json(body, { status });
}

export function apiOk<T>(data: T, status = 200): NextResponse {
  const body: ApiSuccessBody<T> = { ok: true, data };
  return NextResponse.json(body, { status });
}
