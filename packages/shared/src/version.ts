export interface ParsedSemver {
  major: number;
  minor: number;
  patch: number;
  prerelease: string[];
}

/**
 * Mengurai tag atau string semver (mis. "v0.3.0-beta", "0.4.0-beta.2", "1.0.0").
 * Mengembalikan null bila format tidak valid.
 */
export function parseSemver(raw: string): ParsedSemver | null {
  const trimmed = raw.trim().replace(/^v/i, "");
  const withoutBuild = trimmed.split("+")[0] ?? "";
  const dashIdx = withoutBuild.indexOf("-");
  const corePart = dashIdx >= 0 ? withoutBuild.slice(0, dashIdx) : withoutBuild;
  const prePart = dashIdx >= 0 ? withoutBuild.slice(dashIdx + 1) : "";

  const segments = corePart.split(".");
  if (segments.length < 2 || segments.length > 3) return null;

  const major = Number(segments[0]);
  const minor = Number(segments[1]);
  const patch = segments.length === 3 ? Number(segments[2]) : 0;

  if (
    !Number.isInteger(major) ||
    !Number.isInteger(minor) ||
    !Number.isInteger(patch) ||
    major < 0 ||
    minor < 0 ||
    patch < 0 ||
    !/^\d+$/.test(segments[0] ?? "") ||
    !/^\d+$/.test(segments[1] ?? "") ||
    (segments.length === 3 && !/^\d+$/.test(segments[2] ?? ""))
  ) {
    return null;
  }

  const prerelease = prePart
    ? prePart
        .split(".")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  return { major, minor, patch, prerelease };
}

function comparePrereleaseIdentifiers(a: string, b: string): number {
  const aNum = /^\d+$/.test(a);
  const bNum = /^\d+$/.test(b);
  if (aNum && bNum) {
    const diff = Number(a) - Number(b);
    return diff === 0 ? 0 : diff < 0 ? -1 : 1;
  }
  // Menurut SemVer 2.0.0: identifier numerik selalu lebih rendah daripada non-numerik.
  if (aNum && !bNum) return -1;
  if (!aNum && bNum) return 1;
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

/**
 * Membandingkan dua versi SemVer 2.0.0.
 * Mengembalikan -1 jika a < b, 0 jika a == b, atau 1 jika a > b.
 */
export function compareSemver(aRaw: string, bRaw: string): number {
  const a = parseSemver(aRaw);
  const b = parseSemver(bRaw);
  if (!a && !b) return 0;
  if (!a) return -1;
  if (!b) return 1;

  if (a.major !== b.major) return a.major < b.major ? -1 : 1;
  if (a.minor !== b.minor) return a.minor < b.minor ? -1 : 1;
  if (a.patch !== b.patch) return a.patch < b.patch ? -1 : 1;

  const aPre = a.prerelease;
  const bPre = b.prerelease;
  if (aPre.length === 0 && bPre.length === 0) return 0;
  // Rilis stabil (tanpa pre-release) lebih baru dibanding pre-release dengan major.minor.patch sama.
  if (aPre.length === 0) return 1;
  if (bPre.length === 0) return -1;

  const len = Math.max(aPre.length, bPre.length);
  for (let i = 0; i < len; i++) {
    const left = aPre[i];
    const right = bPre[i];
    if (left === undefined) return -1;
    if (right === undefined) return 1;
    const cmp = comparePrereleaseIdentifiers(left, right);
    if (cmp !== 0) return cmp;
  }
  return 0;
}

/**
 * Mengembalikan true jika candidate lebih baru daripada current.
 */
export function isNewerVersion(current: string, candidate: string): boolean {
  return compareSemver(current, candidate) < 0;
}
