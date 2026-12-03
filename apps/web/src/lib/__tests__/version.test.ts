import { describe, expect, it } from "vitest";
import { compareSemver, isNewerVersion, parseSemver } from "@sporeboard/shared";

describe("Utilitas perbandingan SemVer untuk Auto Update", () => {
  it("mengurai tag versi rilis beta dan stabil", () => {
    expect(parseSemver("v0.3.0-beta")).toEqual({
      major: 0,
      minor: 3,
      patch: 0,
      prerelease: ["beta"],
    });
    expect(parseSemver("0.4.0-beta.2")).toEqual({
      major: 0,
      minor: 4,
      patch: 0,
      prerelease: ["beta", "2"],
    });
    expect(parseSemver("invalid")).toBeNull();
  });

  it("membandingkan urutan versi beta dan stabil sesuai SemVer 2.0.0", () => {
    expect(compareSemver("v0.3.0-beta", "0.3.0-beta")).toBe(0);
    expect(isNewerVersion("0.3.0-beta", "0.3.1-beta")).toBe(true);
    expect(isNewerVersion("0.3.0-beta", "0.3.0")).toBe(true);
    expect(isNewerVersion("0.3.0-beta.1", "0.3.0-beta.2")).toBe(true);
    expect(isNewerVersion("0.3.0", "0.3.0-beta")).toBe(false);
    expect(isNewerVersion("0.4.0-beta", "0.3.9")).toBe(false);
  });
});
