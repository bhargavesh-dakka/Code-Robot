import type { ReactNode } from "react";
import { ProfileProvider } from "@/lib/profile-context";
import { GameHud } from "@/components/GameHud";
import { GameNav } from "@/components/GameNav";

export default function GameLayout({ children }: { children: ReactNode }) {
  return (
    <ProfileProvider>
      <div className="space-y-5">
        <GameHud />
        <GameNav />
        {children}
      </div>
    </ProfileProvider>
  );
}
