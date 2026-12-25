"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { getProfile } from "./api";
import type { ApiError } from "./api";
import type { Profile } from "./types";
import { useApi } from "./useApi";

interface ProfileContextValue {
  profile: Profile | undefined;
  error: ApiError | undefined;
  loading: boolean;
  refresh: () => void;
}

const ProfileContext = createContext<ProfileContextValue>({
  profile: undefined,
  error: undefined,
  loading: false,
  refresh: () => {},
});

export function ProfileProvider({ children }: { children: ReactNode }) {
  const { data, error, loading, reload } = useApi(getProfile, "profile");
  const value = useMemo(
    () => ({ profile: data, error, loading, refresh: reload }),
    [data, error, loading, reload],
  );
  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile(): ProfileContextValue {
  return useContext(ProfileContext);
}
