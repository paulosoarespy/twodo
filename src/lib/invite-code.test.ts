import { describe, expect, it } from "vitest";
import { formatInviteCode, normalizeInviteCode } from "./invite-code";

describe("código do convite", () => {
  it.each([" k7p m2q ", "k7p-m2q", "K7P · M2Q"])("normaliza %j", (input) => {
    expect(normalizeInviteCode(input)).toBe("K7PM2Q");
  });

  it("agrupa em 3 + 3", () => {
    expect(formatInviteCode("K7PM2Q")).toBe("K7P · M2Q");
  });
});
