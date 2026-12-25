import Link from "next/link";

interface ResultsProps {
  title: string;
  xpGained: number;
  lab: string | null;
}

export function Results({ title, xpGained, lab }: ResultsProps) {
  return (
    <section className="panel space-y-4" aria-labelledby="results-title">
      <h2 id="results-title">Level complete!</h2>
      <p>
        You finished <strong>{title}</strong> and earned <strong>{xpGained} XP</strong> this run.
      </p>
      <div className="flex flex-wrap gap-3">
        {lab ? (
          <Link href={`/labs/${encodeURIComponent(lab)}`} className="btn">
            Try the lab
          </Link>
        ) : null}
        <Link href="/worlds" className="btn btn-secondary">
          Back to the map
        </Link>
      </div>
    </section>
  );
}
