"use client";

import { useState, useEffect } from "react";
import { getUserLocation, upgradeWithGps } from "@/service/locationService";
import type { UserLocation, UseUserLocationReturn } from "@/types/auth/Auth.types";

const DEFAULT_FALLBACK: UserLocation = { iso2: "LK", countryName: "Sri Lanka" };

export function useUserLocation(): UseUserLocationReturn {
  const [location, setLocation] = useState<UserLocation | null>(null);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    let cancelled = false;

    getUserLocation()
      .then((loc) => {
        if (!cancelled) setLocation(loc);
      })
      .catch(() => {
        if (!cancelled) setLocation(DEFAULT_FALLBACK);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    const abortGps = upgradeWithGps((gpsLocation) => {
      if (!cancelled) setLocation(gpsLocation);
    });

    return () => {
      cancelled = true;
      abortGps();
    };
  }, []);

  return { location, loading };
}
