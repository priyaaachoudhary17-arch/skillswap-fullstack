import type { ApiError } from "@/types/domain";

export class RequestError extends Error {
  code: string; status: number; details?: unknown;
  constructor(message: string, code: string, status: number, details?: unknown) {
    super(message); this.name = "RequestError"; this.code = code; this.status = status; this.details = details;
  }
}
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/v1${path}`, {
    ...init, cache: "no-store", credentials: "include",
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = (body as ApiError).error;
    throw new RequestError(error?.message || "The request could not be completed.", error?.code || "REQUEST_FAILED", response.status, error?.details);
  }
  return body.data as T;
}
