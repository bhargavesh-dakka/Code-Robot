import { MAX_HEARTS, XP_PER_LEVEL } from "@/lib/types";

interface HudProps {
  xp: number;
  level: number;
  hearts: number;
  streak: number;
}

export function Hud({ xp, level, hearts, streak }: HudProps) {
  const safeHearts = Math.max(0, Math.min(MAX_HEARTS, hearts));
  const levelProgress = xp % XP_PER_LEVEL;

  return (
    <section
      aria-label="Player status"
      className="hud flex flex-wrap items-center gap-x-6 gap-y-2 border-2 border-neon-dim bg-panel px-4 py-3 font-pixel text-[0.7rem]"
    >
      <p data-testid="hud-level" className="text-neon">
        LVL <span data-testid="hud-level-value">{level}</span>
      </p>
      <div className="flex items-center gap-2" data-testid="hud-xp">
        <p className="text-neon">
          XP <span data-testid="hud-xp-value">{xp}</span>
        </p>
        <div
          role="progressbar"
          aria-label="Progress to next level"
          aria-valuemin={0}
          aria-valuemax={XP_PER_LEVEL}
          aria-valuenow={levelProgress}
          className="h-3 w-24 border border-neon-dim bg-black"
        >
          <div className="h-full bg-neon" style={{ width: `${levelProgress}%` }} />
        </div>
      </div>
      <p data-testid="hud-hearts" data-value={safeHearts} className="text-magenta">
        <span className="sr-only">{`Hearts: ${safeHearts} of ${MAX_HEARTS}`}</span>
        <span aria-hidden="true">
          {"♥".repeat(safeHearts)}
          <span className="text-muted">{"♡".repeat(MAX_HEARTS - safeHearts)}</span>
        </span>
      </p>
      <p data-testid="hud-streak" className="text-neon">
        STREAK <span data-testid="hud-streak-value">{streak}</span>
        <span className="sr-only"> days</span>
      </p>
    </section>
  );
}
