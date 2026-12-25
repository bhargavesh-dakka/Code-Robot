"use client";

import { useProfile } from "@/lib/profile-context";
import { MAX_HEARTS } from "@/lib/types";
import { ErrorPanel, Loading } from "@/components/StatusPanels";

export default function ProfilePage() {
  const { profile, error, loading, refresh } = useProfile();

  return (
    <div className="space-y-5">
      <h1>Player profile</h1>
      {error && !profile ? (
        <ErrorPanel error={error} onRetry={refresh} title="Could not load your profile" />
      ) : !profile ? (
        loading ? <Loading label="Loading profile..." /> : null
      ) : (
        <section className="panel space-y-4" aria-label="Profile details">
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <dt className="text-sm text-muted">Level</dt>
              <dd className="font-pixel text-neon">{profile.level}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">XP</dt>
              <dd className="font-pixel text-neon">{profile.xp}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Streak (days)</dt>
              <dd className="font-pixel text-neon">{profile.streak}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Hearts</dt>
              <dd className="font-pixel text-magenta">
                {profile.hearts} / {MAX_HEARTS}
              </dd>
            </div>
          </dl>
          <div>
            <h2 className="mb-2">Badges</h2>
            {profile.badges.length === 0 ? (
              <p className="text-muted">No badges yet. Defeat a world boss to earn one!</p>
            ) : (
              <ul className="flex flex-wrap gap-3">
                {profile.badges.map((badge) => (
                  <li key={badge} className="border-2 border-magenta px-3 py-1 text-magenta">
                    {badge}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
