import Link from "next/link";

export default function TitleScreen() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-8 text-center">
      <div className="space-y-4">
        <p className="font-pixel text-xs text-magenta">AI ENGINEERING</p>
        <h1 className="text-3xl leading-snug sm:text-5xl">ARCADE</h1>
        <p className="mx-auto max-w-xl text-muted">
          Learn AI engineering one level at a time: short lessons, quizzes, boss battles and
          hands-on mini-labs.
        </p>
      </div>

      <div className="flex flex-col items-center gap-4">
        <Link href="/placement" className="btn text-base">
          <span className="blink" aria-hidden="true">
            ▶{" "}
          </span>
          PRESS START
        </Link>
        <p className="max-w-md text-sm text-muted">
          Starting takes you to an optional placement quiz that lets experienced learners skip
          ahead.
        </p>
        <Link href="/worlds" className="btn btn-secondary">
          Skip placement, go to the world map
        </Link>
      </div>
    </div>
  );
}
