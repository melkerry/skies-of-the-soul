export function normalizePhone(value: string): string | null {
  const normalized = value.trim().replace(/[\s().-]/g, "");
  return /^\+[1-9]\d{7,14}$/.test(normalized) ? normalized : null;
}

export function optionalEmail(value: string): string | null | undefined {
  const email = value.trim();
  if (!email) return undefined;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

export function validNewPassword(value: string): boolean {
  return value.length >= 8;
}

export function requiredEmail(value: string): string | null {
  return optionalEmail(value) ?? null;
}
