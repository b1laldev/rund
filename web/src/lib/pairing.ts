import { randomBytes, randomInt } from "crypto";

export const PAIRING_TTL_MS = 5 * 60 * 1000;

export function generateCode(): string {
  return randomInt(10000, 100000).toString();
}

export function generateQrToken(): string {
  return randomBytes(16).toString("hex");
}

export function generateDeviceSecret(): string {
  return randomBytes(32).toString("hex");
}
