import { describe, expect, it } from "vitest";

import { normalizePhone, optionalEmail, validNewPassword } from "@/lib/account";

describe("account form rules", () => {
  it("accepts an international mobile number and removes formatting", () => {
    expect(normalizePhone("+1 (415) 555-0132")).toBe("+14155550132");
    expect(normalizePhone("4155550132")).toBeNull();
    expect(normalizePhone("+123")).toBeNull();
  });

  it("allows an empty email but rejects a malformed optional email", () => {
    expect(optionalEmail(" ")).toBeUndefined();
    expect(optionalEmail("mel@example.com")).toBe("mel@example.com");
    expect(optionalEmail("not-an-email")).toBeNull();
  });

  it("requires at least eight characters for a new password", () => {
    expect(validNewPassword("1234567")).toBe(false);
    expect(validNewPassword("12345678")).toBe(true);
  });
});
