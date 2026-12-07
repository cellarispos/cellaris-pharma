import type { ApiChannel, PharmacyApi } from "@shared/contracts/api";
import { mockApi } from "./mock/mock-api";

declare global {
  interface Window {
    /** Exposed by the Electron preload once the main process implements the channels. */
    pharmacy?: PharmacyApi;
  }
}

const api: PharmacyApi = typeof window !== "undefined" && window.pharmacy ? window.pharmacy : mockApi;

/** Typed call into the data layer: `call("medicines:list", { query })`. */
export function call<C extends ApiChannel>(channel: C, ...args: Parameters<PharmacyApi[C]>): ReturnType<PharmacyApi[C]> {
  const fn = api[channel] as (...a: Parameters<PharmacyApi[C]>) => ReturnType<PharmacyApi[C]>;
  return fn(...args);
}

export function friendlyError(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "Something went wrong. Please try again.";
}
