"use client";

import { useState } from "react";
import Link from "next/link";
import { ApiError, getPlacement, getWorlds, submitPlacement } from "@/lib/api";
import { useProfile } from "@/lib/profile-context";
import { useApi } from "@/lib/useApi";
import type { Answer, PlacementResult } from "@/lib/types";
import { AnswerCollector } from "./AnswerCollector";
import { ErrorPanel, Loading } from "./StatusPanels";

export function PlacementOutcome({ result }: { result: PlacementResult }) {
  const { data: worlds } = useApi(getWorlds, "worlds");
  const titles = new Map<string, string>();
  for (const world of worlds ?? []) {
    for (const concept of world.concepts) titles.set(concept.id, concept.title);
  }

  return (
    <section className="panel space-y-4" aria-labelledby="placement-result-title">
      <h2 id="placement-result-title">Placement complete</h2>
      {result.passed_tiers.length > 0 ? (
        <p>
          Tiers passed: <strong>{result.passed_tiers.join(", ")}</strong>
        </p>
      ) : (
        <p>You will start from the very beginning. That is a great place to start!</p>
      )}
      {result.completed_concept_ids.length > 0 ? (
        <div>
          <h3 className="mb-2">Concepts completed for you</h3>
          <ul className="list-disc space-y-1 pl-6">
            {result.completed_concept_ids.map((id) => (
              <li key={id}>{titles.get(id) ?? id}</li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-muted">No concepts were skipped.</p>
      )}
      <Link href="/worlds" className="btn">
        Go to the world map
      </Link>
    </section>
  );
}

export function PlacementQuiz() {
  const { data, error, loading, reload } = useApi(getPlacement, "placement");
  const { refresh } = useProfile();
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [alreadyTaken, setAlreadyTaken] = useState(false);
  const [result, setResult] = useState<PlacementResult | null>(null);

  async function finish(answers: Record<string, Answer>) {
    setBusy(true);
    setSubmitError(null);
    try {
      setResult(await submitPlacement(answers));
      refresh();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) setAlreadyTaken(true);
      else setSubmitError(err instanceof ApiError ? err.detail : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }

  let body;
  if (result) {
    body = <PlacementOutcome result={result} />;
  } else if (error) {
    body = <ErrorPanel error={error} onRetry={reload} title="Could not load the placement quiz" />;
  } else if (!data || loading) {
    body = <Loading label="Loading placement quiz..." />;
  } else if (data.taken || alreadyTaken) {
    body = (
      <section className="panel space-y-3">
        <h2>Placement already taken</h2>
        <p>You have already taken the placement quiz. Your progress is saved on the map.</p>
        <Link href="/worlds" className="btn">
          Go to the world map
        </Link>
      </section>
    );
  } else if (data.questions.length === 0) {
    body = <p className="panel text-muted">There are no placement questions yet. Use Skip placement to start playing.</p>;
  } else {
    body = (
      <>
        <p className="max-w-prose text-muted">
          Answer these questions to skip what you already know. Each question is locked in as you go
          and everything is graded at the end. Not sure? Skip it, you can always learn from level one.
        </p>
        <AnswerCollector
          questions={data.questions}
          finishLabel="Finish placement"
          busy={busy}
          error={submitError}
          onFinish={finish}
          renderMeta={(question) => (
            <p className="text-sm text-magenta">Tier: {question.tier}</p>
          )}
        />
      </>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>Placement quiz</h1>
        {result ? null : (
          <Link href="/worlds" className="btn btn-secondary">
            Skip placement
          </Link>
        )}
      </div>
      {body}
    </div>
  );
}
