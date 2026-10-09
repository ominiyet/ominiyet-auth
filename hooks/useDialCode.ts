"use client";

import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useDeferredValue,
} from "react";
import type { DialCode, UseDialCodeReturn } from "@/types/auth/Auth.types";
import { fetchDialCodes, searchDialCodes } from "@/service/dialCodeService";

const DEFAULT_FALLBACK: DialCode = {
  name: "Sri Lanka",
  code: "+94",
  iso2: "LK",
  flag: "🇱🇰",
};

export function useDialCode(defaultIso2?: string): UseDialCodeReturn {
  const [dialCodes, setDialCodes]       = useState<DialCode[]>([]);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState<string | null>(null);
  const [searchQuery, setSearchQueryRaw] = useState("");
  const [selectedCode, setSelectedCodeRaw] = useState<DialCode | null>(null);

  const deferredQuery = useDeferredValue(searchQuery);

  useEffect(() => {
    let cancelled = false;

    fetchDialCodes()
      .then((codes) => {
        if (cancelled) return;
        setDialCodes(codes);

        const target = defaultIso2
          ? codes.find((c) => c.iso2.toUpperCase() === defaultIso2.toUpperCase())
          : null;

        setSelectedCodeRaw(
          target ?? codes.find((c) => c.iso2 === "LK") ?? codes.find((c) => c.iso2 === "US") ?? DEFAULT_FALLBACK
        );
        setError(null);
      })
      .catch(() => {
        if (cancelled) return;
        setError("Could not load dial codes");
        setSelectedCodeRaw(DEFAULT_FALLBACK);
        setDialCodes([DEFAULT_FALLBACK]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [defaultIso2]);

  const filteredCodes = useMemo(
    () => searchDialCodes(dialCodes, deferredQuery),
    [dialCodes, deferredQuery]
  );

  const setSearchQuery = useCallback((q: string) => {
    setSearchQueryRaw(q);
  }, []);

  const setSelectedCode = useCallback((code: DialCode) => {
    setSelectedCodeRaw(code);
  }, []);

  return {
    dialCodes,
    filteredCodes,
    loading,
    error,
    searchQuery,
    setSearchQuery,
    selectedCode,
    setSelectedCode,
  };
}
