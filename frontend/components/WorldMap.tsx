import Link from "next/link";
import type { World, WorldConcept } from "@/lib/types";

function ConceptItem({ concept }: { concept: WorldConcept }) {
  if (concept.state === "locked") {
    return (
      <li data-state="locked" className="flex items-center gap-2 text-muted">
        <span aria-hidden="true">🔒</span>
        <span>{concept.title}</span>
        <span className="sr-only"> (locked: finish earlier concepts first)</span>
      </li>
    );
  }
  return (
    <li data-state={concept.state} className="flex items-center gap-2">
      <span aria-hidden="true">{concept.state === "completed" ? "✔" : "▶"}</span>
      <Link href={`/concepts/${encodeURIComponent(concept.id)}`}>{concept.title}</Link>
      <span className="text-sm text-muted">
        {concept.state === "completed" ? "(completed)" : `(${concept.difficulty})`}
      </span>
    </li>
  );
}

function LiveWorld({ world }: { world: World }) {
  return (
    <>
      <p className="text-sm text-muted">
        {world.completed_concepts} of {world.authored_concepts} available concepts completed (
        {world.total_concepts} planned in total)
      </p>
      <ul className="space-y-2">
        {world.concepts.map((concept) => (
          <ConceptItem key={concept.id} concept={concept} />
        ))}
      </ul>
      <div>
        {world.boss_unlocked ? (
          <Link href={`/worlds/${encodeURIComponent(world.id)}/boss`} className="btn">
            Fight the boss
          </Link>
        ) : (
          <button type="button" className="btn" disabled>
            Boss locked
          </button>
        )}
        {world.boss_unlocked ? null : (
          <p className="mt-2 text-sm text-muted">Complete every concept in this world to unlock the boss.</p>
        )}
      </div>
    </>
  );
}

export function WorldMap({ worlds }: { worlds: World[] }) {
  const sorted = [...worlds].sort((a, b) => a.order - b.order);
  return (
    <ol className="grid gap-5 md:grid-cols-2">
      {sorted.map((world) => {
        const headingId = `world-${world.id}`;
        const live = world.status === "live";
        return (
          <li key={world.id}>
            <section
              aria-labelledby={headingId}
              data-testid={`world-${world.id}`}
              data-status={world.status}
              className="panel h-full space-y-3"
            >
              <h2 id={headingId}>
                {world.order}. {world.title}
              </h2>
              <p className={live ? "font-bold text-neon" : "font-bold text-muted"}>
                <span aria-hidden="true">{live ? "● " : "🔒 "}</span>
                {live ? "LIVE" : "LOCKED – coming soon"}
              </p>
              {live ? (
                <LiveWorld world={world} />
              ) : (
                <>
                  <p className="text-sm text-muted">
                    {world.total_concepts} concepts planned. This world unlocks in a future release.
                  </p>
                  <ul className="columns-1 gap-6 text-sm text-muted sm:columns-2">
                    {world.concept_names.map((name) => (
                      <li key={name} className="break-inside-avoid">
                        {name}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          </li>
        );
      })}
    </ol>
  );
}
