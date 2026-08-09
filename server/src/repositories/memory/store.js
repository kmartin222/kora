import { randomUUID } from "node:crypto";

export function nextId() {
  return randomUUID();
}

/** Deep-clone so callers can never mutate what's sitting in the fake store
 * by holding a reference to a returned object — matches the isolation the
 * real Mongoose repositories give you for free via serialization. */
export function clone(value) {
  return value === null || value === undefined ? value : JSON.parse(JSON.stringify(value));
}
