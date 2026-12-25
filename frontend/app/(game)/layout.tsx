import Link from "next/link";
import type { ReactNode } from "react";
import { ProfileProvider } from "@/lib/profile-context";
import { GameHud } from "@/components/GameHud";

export default function GameLayout({ children }: { children: ReactNode }) {
  return (
    <ProfileProvider>
      <div className="space-y-5">
        <GameHud />
        <nav aria-label="Game" className="flex flex-wrap gap-4 text-sm">
          <Link href="/worlds">World map</Link>
          <Link href="/profile">Profile</Link>
          <Link href="/">Title screen</Link>
        </nav>
        {children}
      </div>
    </ProfileProvider>
  );
}
