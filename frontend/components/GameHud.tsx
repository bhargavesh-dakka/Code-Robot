"use client";

import { useProfile } from "@/lib/profile-context";
import { Hud } from "./Hud";

export function GameHud() {
  const { profile, error, loading, refresh } = useProfile();

  if (profile) {
    return <Hud xp={profile.xp} level={profile.level} hearts={profile.hearts} streak={profile.streak} />;
  }
  if (error) {
    return (
      <div className="panel flex items-center justify-between gap-3" role="alert">
        <p>Could not load your player stats: {error.detail}</p>
        <button type="button" className="btn btn-secondary" onClick={refresh}>
          Retry
        </button>
      </div>
    );
  }
  return (
    <p role="status" className="panel text-muted">
      {loading ? "Loading player stats..." : ""}
    </p>
  );
}
