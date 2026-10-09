/**
 * dialCodeService.ts
 *
 * Builds the dial-code list using:
 *  - `react-phone-number-input` / `libphonenumber-js`  – for ISO codes & calling codes
 *  - `Intl.DisplayNames`                               – for authoritative English country names
 */

import type { DialCode } from "@/types/auth/Auth.types";
import { getCountries, getCountryCallingCode } from "react-phone-number-input";

// ─── helpers ──────────────────────────────────────────────────────────────────

/** Converts an ISO 3166-1 alpha-2 code to the corresponding emoji flag. */
function isoToFlag(iso2: string): string {
  return iso2
    .toUpperCase()
    .replace(/./g, (char) =>
      String.fromCodePoint(127397 + char.charCodeAt(0))
    );
}

/**
 * Intl.DisplayNames instance for English country names.
 * Constructed once; reused for all lookups.
 */
const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

/** Returns the English display name for an ISO 3166-1 alpha-2 code. */
function getCountryName(iso2: string): string {
  try {
    return regionNames.of(iso2) ?? iso2;
  } catch {
    return iso2;
  }
}

// ─── module-level cache ────────────────────────────────────────────────────────

const DIAL_CODES: DialCode[] = (() => {
  const codes: DialCode[] = [];

  for (const iso2 of getCountries()) {
    let callingCode: string;
    try {
      callingCode = getCountryCallingCode(iso2);
    } catch {
      continue;
    }

    if (!callingCode) continue;

    // Normalise: ensure the code starts with "+"
    const dialCode = callingCode.startsWith("+")
      ? callingCode
      : `+${callingCode}`;

    // Guard against non-numeric values
    if (!/^\+\d+$/.test(dialCode)) continue;

    const name = getCountryName(iso2);

    codes.push({
      name,
      code: dialCode,
      iso2,
      flag: isoToFlag(iso2),
    });
  }

  return codes.sort((a, b) => a.name.localeCompare(b.name));
})();

export async function fetchDialCodes(): Promise<DialCode[]> {
  return DIAL_CODES;
}

export function searchDialCodes(codes: DialCode[], query: string): DialCode[] {
  const q = query.toLowerCase().trim();
  if (!q) return codes;

  const qDigits = q.replace(/^\+/, "");
  const qWithPlus = q.startsWith("+") ? q : `+${qDigits}`;

  const nameStartsWith: DialCode[] = [];
  const codeStartsWith: DialCode[] = [];
  const rest: DialCode[] = [];

  for (const c of codes) {
    const name = c.name.toLowerCase();
    const code = c.code.toLowerCase(); // e.g. "+94"
    const iso  = c.iso2.toLowerCase(); // e.g. "lk"

    const nameMatch  = name.includes(q);
    const codeMatch  = code.includes(qWithPlus) || code.includes(qDigits);
    const isoMatch   = iso === q || iso === qDigits;

    if (!nameMatch && !codeMatch && !isoMatch) continue;

    if (name.startsWith(q)) {
      nameStartsWith.push(c);
    } else if (code.startsWith(qWithPlus) || iso.startsWith(q)) {
      codeStartsWith.push(c);
    } else {
      rest.push(c);
    }
  }

  return [...nameStartsWith, ...codeStartsWith, ...rest];
}
