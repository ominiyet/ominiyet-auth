import type { UserLocation } from "@/types/auth/Auth.types";

const DEFAULT_FALLBACK: UserLocation = { iso2: "LK", countryName: "Sri Lanka" };

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

function isoToLocation(iso2: string): UserLocation {
  return {
    iso2,
    countryName: regionNames.of(iso2) ?? iso2,
  };
}

// ─── Phase 1: IP-based detection ─────────────────────────────────────────────

let ipCached: UserLocation | null = null;
let ipInflight: Promise<UserLocation> | null = null;

async function fromIpApi(signal: AbortSignal): Promise<UserLocation> {
  const res = await fetch("https://ipapi.co/json/", {
    signal,
    credentials: "omit",
    cache: "no-store",
  });
  if (!res.ok) throw new Error("ipapi failed");
  const data = await res.json();
  const iso2 = (data.country_code as string) ?? "";
  if (!iso2) throw new Error("No country_code");
  return isoToLocation(iso2);
}

async function fromCloudflare(signal: AbortSignal): Promise<UserLocation> {
  const res = await fetch("https://cloudflare.com/cdn-cgi/trace", {
    signal,
    credentials: "omit",
    cache: "no-store",
  });
  if (!res.ok) throw new Error("cloudflare trace failed");
  const text = await res.text();
  const match = text.match(/^loc=([A-Z]{2})$/m);
  if (!match) throw new Error("No loc in cloudflare trace");
  return isoToLocation(match[1]);
}

export async function getUserLocation(): Promise<UserLocation> {
  if (ipCached) return ipCached;
  if (ipInflight) return ipInflight;

  ipInflight = (async (): Promise<UserLocation> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const location = await fromIpApi(controller.signal).catch(() =>
        fromCloudflare(controller.signal)
      );
      ipCached = location;
      return location;
    } catch {
      ipCached = DEFAULT_FALLBACK;
      return DEFAULT_FALLBACK;
    } finally {
      clearTimeout(timer);
      ipInflight = null;
    }
  })();

  return ipInflight;
}

// ─── Phase 2: GPS-based detection ────────────────────────────────────────────

async function fromGps(signal: AbortSignal): Promise<UserLocation> {
  const coords = await new Promise<GeolocationCoordinates>((resolve, reject) => {
    if (!navigator?.geolocation) {
      reject(new Error("Geolocation not supported"));
      return;
    }

    if (signal.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }

    const onAbort = () => reject(new DOMException("Aborted", "AbortError"));
    signal.addEventListener("abort", onAbort, { once: true });

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        signal.removeEventListener("abort", onAbort);
        resolve(pos.coords);
      },
      (err) => {
        signal.removeEventListener("abort", onAbort);
        reject(err);
      },
      {
        enableHighAccuracy: false,
        timeout: 10_000,
        maximumAge: 600_000,
      }
    );
  });

  const { latitude, longitude } = coords;
  const res = await fetch(
    `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`,
    { signal, credentials: "omit", cache: "no-store" }
  );
  if (!res.ok) throw new Error("Reverse geocode failed");
  const data = await res.json();
  const iso2 = (data.countryCode as string) ?? "";
  if (!iso2) throw new Error("No countryCode in geocode response");
  return isoToLocation(iso2);
}

export function upgradeWithGps(
  onUpgrade: (location: UserLocation) => void
): () => void {
  const controller = new AbortController();

  fromGps(controller.signal)
    .then((location) => {
      ipCached = location;
      onUpgrade(location);
    })
    .catch(() => {
      // Denied or timed out - silently ignore
    });

  return () => controller.abort();
}
