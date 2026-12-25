"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ApiError, getBoss, submitBoss } from "@/lib/api";
import { useProfile } from "@/lib/profile-context";
import { useApi } from "@/lib/useApi";
import type { Answer, BossResult } from "@/lib/types";
import { AnswerCollector } from "@/components/AnswerCollector";
import { ErrorPanel, Loading } from "@/components/StatusPanels";

export default function BossPage() {
  const params = useParams<{ id: string }>();
  const worldId = params.id;
  const { data, error, loading, reload } = useApi(() => getBoss(worldId), `boss:${worldId}`);
  const { refresh } = useProfile();
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<BossResult | null>(null);

  async function finish(answers: Record<string, Answer>) {
    setBusy(true);
    setSubmitError(null);
    try {
      setResult(await submitBoss(worldId, answers));
      refresh();
    } catch (err) {
      setSubmitError(err instanceof ApiError ? err.detail : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (error) {
    return (
      <ErrorPanel
        error={error}
        title={error.status === 403 ? "The boss is still locked" : "Could not load the boss battle"}
        onRetry={error.status === 0 ? reload : undefined}
      />
    );
  }
  if (!data || loading) return <Loading label="Summoning the boss..." />;

  if (result) {
    return (
      <section className="panel space-y-4" aria-labelledby="boss-result-title">
        <h1 id="boss-result-title">{result.passed ? "Boss defeated!" : "The boss wins this round"}</h1>
        <p>
          You answered <strong>{result.correct}</strong> of <strong>{result.total}</strong> correctly
          ({Math.round(result.score * 100)}%).
        </p>
        <p>XP gained: {result.xp_gained}</p>
        {result.badge ? (
          <p className="font-bold text-magenta">Badge earned: {result.badge}</p>
        ) : null}
        {result.passed ? null : <p>Review the lessons and challenge the boss again.</p>}
        <Link href="/worlds" className="btn">
          Back to the map
        </Link>
      </section>
    );
  }

  return (
    <div className="space-y-5">
      <h1>Boss battle: {data.world}</h1>
      <p className="text-muted">
        Answer all {data.questions.length} questions. Your answers are graded together at the end.
      </p>
      <AnswerCollector
        questions={data.questions}
        finishLabel="Face the boss"
        busy={busy}
        error={submitError}
        onFinish={finish}
      />
    </div>
  );
}
