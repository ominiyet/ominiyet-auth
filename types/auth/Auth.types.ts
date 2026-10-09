export interface UseUserLocationReturn {
    location: UserLocation | null;
    loading: boolean;
}

export interface UseDialCodeReturn {
    dialCodes: DialCode[];
    filteredCodes: DialCode[];
    loading: boolean;
    error: string | null;
    searchQuery: string;
    setSearchQuery: (q: string) => void;
    selectedCode: DialCode | null;
    setSelectedCode: (code: DialCode) => void;
}

export interface DialCode {
    name: string;
    code: string;       // e.g. "+1", "+94"
    iso2: string;       // e.g. "US", "LK"
    flag: string;       // emoji flag
}

export interface UserLocation {
    iso2: string;       // e.g. "US", "LK"
    countryName: string;
}
